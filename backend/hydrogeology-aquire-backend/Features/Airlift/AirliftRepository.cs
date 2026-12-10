using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using static hydrogeology_aquire_backend.Features.Airlift.AirliftReportMapper;

namespace hydrogeology_aquire_backend.Features.Airlift
{
    /// <summary>
    /// Airlift sessions and their steps. SQL text lives in
    /// <see cref="AirliftSql"/>, row mapping in <see cref="AirliftReportMapper"/>;
    /// validation and transaction handling stay here.
    /// </summary>
    public class AirliftRepository : IAirliftRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public AirliftRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<IReadOnlyList<AirliftReportSummary>> ListAirliftReportsByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default)
        {
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            var rows = await connection.QueryAsync<AirliftReportSummary>(
                new CommandDefinition(AirliftSql.ListByDrillHoleId, new { DrillHoleId = drillHoleId },
                    cancellationToken: cancellationToken));
            return rows.ToList();
        }

        public Task<AirliftReport?> GetAirliftReportByIdAsync(
            string reportId, CancellationToken cancellationToken = default) =>
            ReadReportAsync(AirliftSql.GetById, new { Id = reportId }, cancellationToken);

        public Task<AirliftReport?> GetAirliftReportByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default) =>
            // Compatibility for other existing pages: the latest session only.
            ReadReportAsync(AirliftSql.GetLatestByDrillHoleId, new { DrillHoleId = drillHoleId }, cancellationToken);

        /// <summary>One report and its steps, from a GetById-shaped batch.</summary>
        private async Task<AirliftReport?> ReadReportAsync(
            string sql, object parameters, CancellationToken cancellationToken)
        {
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));
            var row = (await multi.ReadAsync<AirliftReportRow>()).FirstOrDefault();
            var steps = (await multi.ReadAsync<AirliftStep>()).ToList();
            if (row is null) return null;
            var report = row.ToModel();
            report.Steps = steps;
            return report;
        }

        /// <summary>
        /// Delete only the requested report for the specified hole. All writes are in
        /// one transaction; Input Report tables are intentionally untouched.
        /// </summary>
        public async Task<bool> DeleteAirliftReportAsync(
            string reportId, string drillHoleId, CancellationToken cancellationToken = default)
        {
            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();
            try
            {
                var found = await connection.QuerySingleOrDefaultAsync<string>(
                    new CommandDefinition(AirliftSql.LockForDelete, new { ReportId = reportId, DrillHoleId = drillHoleId },
                        transaction, cancellationToken: cancellationToken));
                if (found is null)
                {
                    transaction.Rollback();
                    return false;
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    AirliftSql.DeleteStepsForDelete,
                    new { ReportId = reportId }, transaction, cancellationToken: cancellationToken));
                var deleted = await connection.ExecuteAsync(new CommandDefinition(
                    AirliftSql.DeleteReport,
                    new { ReportId = reportId, DrillHoleId = drillHoleId }, transaction,
                    cancellationToken: cancellationToken));
                if (deleted != 1)
                    throw new InvalidOperationException("The selected Airlift session could not be deleted.");

                transaction.Commit();
                return true;
            }
            catch
            {
                transaction.Rollback();
                throw;
            }
        }

        public async Task<AirliftReport> SaveAirliftReportAsync(
            AirliftReport airliftReport,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(airliftReport.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(airliftReport));

            if (string.IsNullOrWhiteSpace(airliftReport.Id))
                airliftReport.Id = Guid.NewGuid().ToString();

            var header = airliftReport.Header ?? new AirliftHeader();
            var reception = airliftReport.Reception ?? new AirliftReception();

            // Validate the persisted session type. Never silently turn an unknown value
            // into DOUBLE: that would hide a broken client/server mapping.
            var airliftTypeId = header.AirliftTypeId?.Trim().ToUpperInvariant();
            if (airliftTypeId != "SINGLE" && airliftTypeId != "DOUBLE")
                throw new ArgumentException("AirliftTypeId must be SINGLE or DOUBLE.", nameof(airliftReport));

            // Enforce the business rule on the server even for direct API calls.
            var waterColumn = airliftTypeId == "SINGLE"
                ? new AirliftColumn { Kind = "water", IsUsed = false, Type = string.Empty,
                    DiameterMm = null, DepthM = null }
                : header.WaterColumn;


            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            // Verify Employee IDs against the database; do not trust client-supplied names.
            // Unmatched legacy text stays untouched while its FK remains NULL.
            // Both ids are looked up in one query; the supervisor is still
            // checked first, so an unknown id is reported exactly as before.
            string? selectedSupervisorName;
            string? selectedHydrogeologistName;
            try
            {
                var ids = new[] { reception.SupervisorId, reception.HydrogeologistId }
                    .Where(id => id.HasValue).Select(id => id!.Value).Distinct().ToList();

                var employees = ids.Count == 0
                    ? new Dictionary<int, EmployeeNameRow>()
                    : (await connection.QueryAsync<EmployeeNameRow>(new CommandDefinition(
                        AirliftSql.EmployeeNames, new { Ids = ids }, transaction,
                        cancellationToken: cancellationToken)))
                        .ToDictionary(employee => employee.Id);

                string? ResolveEmployeeName(int? employeeId)
                {
                    if (!employeeId.HasValue) return null;
                    if (!employees.TryGetValue(employeeId.Value, out var nameParts))
                        throw new ArgumentException($"Unknown Employee ID: {employeeId.Value}");
                    return FullName(nameParts);
                }

                selectedSupervisorName = ResolveEmployeeName(reception.SupervisorId);
                selectedHydrogeologistName = ResolveEmployeeName(reception.HydrogeologistId);
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            var parameters = ToParameters(
                airliftReport, header, reception, airliftTypeId, waterColumn,
                selectedSupervisorName, selectedHydrogeologistName);

            try
            {
                var existingHoleId = await connection.ExecuteScalarAsync<string?>(
                    new CommandDefinition(AirliftSql.ExistingHole, new { airliftReport.Id }, transaction,
                        cancellationToken: cancellationToken));
                if (existingHoleId is not null &&
                    !string.Equals(existingHoleId, airliftReport.DrillHoleId, StringComparison.Ordinal))
                {
                    throw new ArgumentException("This Airlift Id belongs to another drillhole.");
                }

                await connection.ExecuteAsync(new CommandDefinition(
                    AirliftSql.Upsert, parameters, transaction, cancellationToken: cancellationToken));

                var reportId = airliftReport.Id;

                await connection.ExecuteAsync(new CommandDefinition(
                    AirliftSql.DeleteSteps, new { AirliftReportId = reportId },
                    transaction, cancellationToken: cancellationToken));

                var stepRows = ToStepRows(airliftReport.Steps, reportId);

                if (stepRows.Count > 0)
                {
                    await ChildRowWriter.InsertAsync(
                        connection, transaction, AirliftSql.InsertStep, stepRows, cancellationToken);
                }

                transaction.Commit();
            }
            catch
            {
                transaction.Rollback();
                throw;
            }

            return await GetAirliftReportByIdAsync(airliftReport.Id, cancellationToken)
                   ?? airliftReport;
        }
    }
}
