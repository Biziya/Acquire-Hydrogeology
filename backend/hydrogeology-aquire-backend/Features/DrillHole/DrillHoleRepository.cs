using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;

namespace hydrogeology_aquire_backend.Features.DrillHole
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class DrillHoleRepository : IDrillHoleRepository
    {
        private const string selectObject = @"ACQMN01.dbo.DataExplorer_Collar";
        private const string SelectColumns = @"
        CAST(c.[HoleID]  AS NVARCHAR(64)) AS HoleId,
        CAST(c.[Project] AS NVARCHAR(64)) AS ProjectId,
        c.[Prospect], c.[Tenement], c.[MaxDepth],
        c.[Start Date] AS StartDate,
        c.[End Date]   AS EndDate,
        c.[Grid], c.[CoordinateSet],
        c.[X], c.[Y], c.[Z],
        c.[HolePurpose], c.[SubPurpose], c.[HoleStatus]";


        private readonly ISqlConnectionFactory _connectionFactory;

        public DrillHoleRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<List<DrillHole>> GetDrillHolesByProjectAsync(
    string projectId, CancellationToken cancellationToken = default)
        {
            // ORDER BY HoleName went with the column; the id is what the
            // selector and every report actually show.
            var sql = $@"
SELECT   {SelectColumns}
FROM     {selectObject} AS c
WHERE    c.[Project] = @ProjectId
ORDER BY c.[HoleID];";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var holes = await connection.QueryAsync<DrillHole>(
                new CommandDefinition(sql, new { ProjectId = projectId },
                    cancellationToken: cancellationToken));

            return holes.ToList();
        }

        public async Task<DrillHole?> GetDrillHoleByIdAsync(
            string holeId, CancellationToken cancellationToken = default)
        {
            /*
             * TOP 1 because the view has no key: a duplicated hole id would
             * otherwise throw on QuerySingleOrDefault.
             */
            var sql = $@"
SELECT TOP 1 {SelectColumns}
FROM   {selectObject} AS c
WHERE  c.[HoleID] = @HoleId;";

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            return await connection.QuerySingleOrDefaultAsync<DrillHole>(
                new CommandDefinition(sql, new { HoleId = holeId },
                    cancellationToken: cancellationToken));
        }
    }
}
