using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;

namespace hydrogeology_aquire_backend.Features.Project
{
    // Imported inside the namespace: at file level a sibling feature
    // namespace of the same name would hide these types (CS0118).
    using hydrogeology_aquire_backend.Features.Shared;

    public class ProjectRepository : IProjectRepository
    {        
        private readonly ISqlConnectionFactory _connectionFactory;

        public ProjectRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<List<Project>> GetProjectsAsync(CancellationToken cancellationToken = default)
        {
            /*
             * One pass over the collar view: the project list is its distinct
             * Project values, so reading the holes gives both. A hole with no
             * Project is skipped rather than collected under a blank code.
             */
            const string sql = """
        SELECT   CAST(c.[HoleID]  AS NVARCHAR(64)) AS HoleId,
                 CAST(c.[Project] AS NVARCHAR(64)) AS ProjectId,
                 c.[Prospect], c.[Tenement], c.[MaxDepth],
                 c.[Start Date] AS StartDate,
                 c.[End Date]   AS EndDate,
                 c.[Grid], c.[CoordinateSet],
                 c.[X], c.[Y], c.[Z],
                 c.[HolePurpose], c.[SubPurpose], c.[HoleStatus]
        FROM     ACQMN01.dbo.DataExplorer_Collar AS c
        WHERE    c.[Project] IS NOT NULL
          AND    LTRIM(RTRIM(c.[Project])) <> ''
        ORDER BY c.[Project], c.[HoleID];
        """;

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var holes = await connection.QueryAsync<DrillHole>(
                new CommandDefinition(sql, cancellationToken: cancellationToken));

            return holes
                .GroupBy(hole => hole.ProjectId)
                .Select(group => new Project
                {
                    ProjectId = group.Key,
                    DrillHoles = group.ToList(),
                })
                .ToList();
        }

        public async Task<Project?> GetProjectByHoleIdAsync(string holeId, CancellationToken cancellationToken = default)
        {
            const string sql = """
        SELECT TOP 1 CAST(c.[Project] AS NVARCHAR(64))
        FROM   ACQMN01.dbo.DataExplorer_Collar AS c
        WHERE  c.[HoleID] = @HoleId;
        """;

            using var connection =
                await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var projectId = await connection.QuerySingleOrDefaultAsync<string>(
                new CommandDefinition(sql, new { HoleId = holeId },
                    cancellationToken: cancellationToken));

            return projectId is null ? null : new Project { ProjectId = projectId };
        }
    }
}