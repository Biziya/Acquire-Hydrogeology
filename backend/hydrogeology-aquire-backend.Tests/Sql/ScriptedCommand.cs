using System.Collections;
using System.Data;
using System.Data.Common;
using System.Diagnostics.CodeAnalysis;

namespace hydrogeology_aquire_backend.Tests.Sql;

/// <summary>A command that records itself in its <see cref="ScriptedDatabase"/> when executed.</summary>
internal sealed class ScriptedCommand(ScriptedDatabase database, int connection) : DbCommand
{
    private readonly ParameterList _parameters = new();

    [AllowNull]
    public override string CommandText { get; set; } = string.Empty;
    public override int CommandTimeout { get; set; }
    public override CommandType CommandType { get; set; }
    public override bool DesignTimeVisible { get; set; }
    public override UpdateRowSource UpdatedRowSource { get; set; }
    protected override DbConnection? DbConnection { get; set; }
    protected override DbParameterCollection DbParameterCollection => _parameters;
    protected override DbTransaction? DbTransaction { get; set; }

    public override void Cancel() { }
    public override void Prepare() { }
    protected override DbParameter CreateDbParameter() => new Parameter();

    public override int ExecuteNonQuery()
    {
        Record();
        return 1;
    }

    public override object? ExecuteScalar()
    {
        Record();
        return database.ScalarFor(CommandText);
    }

    protected override DbDataReader ExecuteDbDataReader(CommandBehavior behavior)
    {
        Record();
        var parameters = _parameters.Items.ToDictionary(
            p => p.ParameterName.TrimStart('@'),
            p => p.Value is DBNull ? null : p.Value,
            StringComparer.OrdinalIgnoreCase);
        return new DataTableReader(database.TablesFor(CommandText, parameters));
    }

    private void Record() => database.Record(new RecordedCommand(
        connection,
        CommandText,
        _parameters.Items.Select(p => (p.ParameterName, p.Value is DBNull ? null : p.Value, p.DbType)).ToList(),
        DbTransaction is not null));

    private sealed class Parameter : DbParameter
    {
        public override DbType DbType { get; set; } = DbType.String;
        public override ParameterDirection Direction { get; set; } = ParameterDirection.Input;
        public override bool IsNullable { get; set; }
        [AllowNull]
        public override string ParameterName { get; set; } = string.Empty;
        [AllowNull]
        public override string SourceColumn { get; set; } = string.Empty;
        public override bool SourceColumnNullMapping { get; set; }
        public override int Size { get; set; }
        public override object? Value { get; set; }
        public override void ResetDbType() => DbType = DbType.String;
    }

    private sealed class ParameterList : DbParameterCollection
    {
        public readonly List<DbParameter> Items = new();

        public override int Count => Items.Count;
        public override object SyncRoot => Items;
        public override int Add(object value) { Items.Add((DbParameter)value); return Items.Count - 1; }
        public override void AddRange(Array values) { foreach (var v in values) Add(v); }
        public override void Clear() => Items.Clear();
        public override bool Contains(object value) => Items.Contains((DbParameter)value);
        public override bool Contains(string value) => IndexOf(value) >= 0;
        public override void CopyTo(Array array, int index) => ((ICollection)Items).CopyTo(array, index);
        public override IEnumerator GetEnumerator() => Items.GetEnumerator();
        public override int IndexOf(object value) => Items.IndexOf((DbParameter)value);
        public override int IndexOf(string parameterName) =>
            Items.FindIndex(p => string.Equals(Trim(p.ParameterName), Trim(parameterName), StringComparison.OrdinalIgnoreCase));
        public override void Insert(int index, object value) => Items.Insert(index, (DbParameter)value);
        public override void Remove(object value) => Items.Remove((DbParameter)value);
        public override void RemoveAt(int index) => Items.RemoveAt(index);
        public override void RemoveAt(string parameterName) => Items.RemoveAt(IndexOf(parameterName));
        protected override DbParameter GetParameter(int index) => Items[index];
        protected override DbParameter GetParameter(string parameterName) => Items[IndexOf(parameterName)];
        protected override void SetParameter(int index, DbParameter value) => Items[index] = value;
        protected override void SetParameter(string parameterName, DbParameter value) => Items[IndexOf(parameterName)] = value;

        private static string Trim(string? name) => (name ?? string.Empty).TrimStart('@');
    }
}
