using System.Data;
using System.Data.Common;
using System.Diagnostics.CodeAnalysis;
using hydrogeology_aquire_backend.Infrastructure.Data;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>One command as the database would have received it.</summary>
public sealed record RecordedCommand(
    int Connection,
    string Text,
    IReadOnlyList<(string Name, object? Value, DbType DbType)> Parameters,
    bool InTransaction);

/// <summary>
/// Lets the real repositories run, through Dapper, without a database: every
/// command is recorded (one entry = one round trip), non-queries report one
/// row affected, and readers return whatever <see cref="Results"/> scripts
/// for the SQL text (by default one empty result set per SELECT).
/// </summary>
public sealed class ScriptedDatabase : ISqlConnectionFactory
{
    private readonly List<RecordedCommand> _commands = new();

    public IReadOnlyList<RecordedCommand> Commands => _commands;

    public int ConnectionsOpened { get; private set; }

    /// <summary>
    /// First matching SQL fragment wins; it gets the parameters by name (without
    /// the @). Each table is one result set.
    /// </summary>
    public List<(string Fragment, Func<IReadOnlyDictionary<string, object?>, DataTable[]> Tables)> Results { get; } = new();

    /// <summary>First matching SQL fragment wins; otherwise ExecuteScalar returns null.</summary>
    public List<(string Fragment, object? Value)> Scalars { get; } = new();

    public Task<IDbConnection> CreateOpenConnectionAsync(CancellationToken cancellationToken = default)
    {
        ConnectionsOpened++;
        return Task.FromResult<IDbConnection>(new Connection(this, ConnectionsOpened));
    }

    internal void Record(RecordedCommand command) => _commands.Add(command);

    internal DataTable[] TablesFor(string text, IReadOnlyDictionary<string, object?> parameters)
    {
        foreach (var (fragment, tables) in Results)
            if (text.Contains(fragment, StringComparison.Ordinal)) return tables(parameters);

        // One empty result set per SELECT, with a single column so Dapper
        // has something to bind to.
        var selects = text.Split("SELECT", StringSplitOptions.None).Length - 1;
        return Enumerable.Range(0, Math.Max(selects, 1)).Select(_ => Table("Id")).ToArray();
    }

    internal object? ScalarFor(string text)
    {
        foreach (var (fragment, value) in Scalars)
            if (text.Contains(fragment, StringComparison.Ordinal)) return value;
        return null;
    }

    /// <summary>A result set with the given columns and rows.</summary>
    public static DataTable Table(string columns, params object?[][] rows)
    {
        var table = new DataTable();
        var names = columns.Split(',', StringSplitOptions.TrimEntries);
        for (var i = 0; i < names.Length; i++)
        {
            var type = rows.Select(row => row[i]).FirstOrDefault(value => value is not null)?.GetType() ?? typeof(string);
            table.Columns.Add(names[i], type);
        }
        foreach (var row in rows) table.Rows.Add(row.Select(value => value ?? DBNull.Value).ToArray());
        return table;
    }

    private sealed class Connection(ScriptedDatabase database, int number) : DbConnection
    {
        [AllowNull]
        public override string ConnectionString { get; set; } = string.Empty;
        public override string Database => "scripted";
        public override string DataSource => "scripted";
        public override string ServerVersion => "16.0";
        public override ConnectionState State => ConnectionState.Open;
        public override void ChangeDatabase(string databaseName) { }
        public override void Close() { }
        public override void Open() { }
        protected override DbTransaction BeginDbTransaction(IsolationLevel isolationLevel) => new Transaction(this);
        protected override DbCommand CreateDbCommand() => new ScriptedCommand(database, number) { Connection = this };
    }

    private sealed class Transaction(DbConnection connection) : DbTransaction
    {
        public override IsolationLevel IsolationLevel => IsolationLevel.ReadCommitted;
        protected override DbConnection DbConnection => connection;
        public override void Commit() { }
        public override void Rollback() { }
    }
}
