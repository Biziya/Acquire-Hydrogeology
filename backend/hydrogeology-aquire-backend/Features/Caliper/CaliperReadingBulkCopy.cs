using System.Data;
using Microsoft.Data.SqlClient;

namespace hydrogeology_aquire_backend.Features.Caliper
{
    /// <summary>
    /// Writes caliper readings with one SqlBulkCopy instead of one INSERT per
    /// reading; a LAS import can run to several thousand rows.
    /// <para>
    /// Chosen to store exactly what the per-row INSERT stored:
    /// <list type="bullet">
    /// <item>same columns, values and row order, inside the caller's transaction;</item>
    /// <item><c>CheckConstraints</c>, <c>FireTriggers</c> and <c>KeepNulls</c>, because
    /// a plain bulk copy skips CHECK constraints and triggers and replaces NULL
    /// with the column default, where INSERT does none of those;</item>
    /// <item>decimals rounded half away from zero to the DECIMAL(9,3) scale of
    /// Depth, Caliper and ImportedCaliper (Database/05_CaliperTables.sql), which
    /// is how SQL Server converts an INSERT parameter, whereas SqlBulkCopy would
    /// truncate.</item>
    /// </list>
    /// </para>
    /// </summary>
    internal static class CaliperReadingBulkCopy
    {
        private const string Table = "dbo.HG_CaliperReading";

        /// <summary>Scale of the DECIMAL(9,3) reading columns.</summary>
        private const int Scale = 3;

        private const SqlBulkCopyOptions Options =
            SqlBulkCopyOptions.CheckConstraints |
            SqlBulkCopyOptions.FireTriggers |
            SqlBulkCopyOptions.KeepNulls;

        /// <summary>
        /// One row per reading, in order; blank ids get a new GUID.
        /// </summary>
        public static DataTable ToDataTable(IEnumerable<CaliperReading> readings, string caliperLogId)
        {
            /*
             * A repeated depth is dropped rather than inserted. The
             * clustered index is unique on (CaliperLogId, Depth), so a
             * malformed LAS with a duplicated depth would otherwise fail
             * the whole save; and keeping both would double-count that
             * step's volume into every total on the page. First one wins,
             * which is the one the page is already showing.
             */
            var seenDepths = new HashSet<decimal>();

            var table = new DataTable();
            table.Columns.Add("Id", typeof(string));
            table.Columns.Add("CaliperLogId", typeof(string));
            table.Columns.Add("Depth", typeof(decimal));
            table.Columns.Add("Caliper", typeof(decimal));
            table.Columns.Add("ImportedCaliper", typeof(decimal));
            table.Columns.Add("IsFilled", typeof(bool));
            table.Columns.Add("IsEdited", typeof(bool));
            table.Columns.Add("IsSeed", typeof(bool));

            foreach (var reading in readings.Where(reading => seenDepths.Add(reading.Depth)))
            {
                table.Rows.Add(
                    string.IsNullOrWhiteSpace(reading.Id) ? Guid.NewGuid().ToString() : reading.Id,
                    caliperLogId,
                    Round(reading.Depth),
                    reading.Caliper is decimal caliper ? Round(caliper) : DBNull.Value,
                    reading.ImportedCaliper is decimal imported ? Round(imported) : DBNull.Value,
                    reading.IsFilled,
                    reading.IsEdited,
                    reading.IsSeed);
            }

            return table;
        }

        public static async Task WriteAsync(
            SqlConnection connection,
            SqlTransaction transaction,
            DataTable rows,
            CancellationToken cancellationToken)
        {
            using var bulkCopy = new SqlBulkCopy(connection, Options, transaction)
            {
                DestinationTableName = Table,
            };

            foreach (DataColumn column in rows.Columns)
                bulkCopy.ColumnMappings.Add(column.ColumnName, column.ColumnName);

            await bulkCopy.WriteToServerAsync(rows, cancellationToken);
        }

        private static decimal Round(decimal value) =>
            Math.Round(value, Scale, MidpointRounding.AwayFromZero);
    }
}
