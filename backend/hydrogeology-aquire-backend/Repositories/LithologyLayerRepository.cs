using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class LithologyLayerRepository : ILithologyLayerRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public LithologyLayerRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<List<LithologyLayer>> GetLithologyLayersByDrillHoleIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            const string sql = @"
SELECT  Id, DrillHoleId, FromDepth, ToDepth, LithologyType, [Description]
FROM    dbo.HG_LithologyLayer
WHERE   DrillHoleId = @DrillHoleId
ORDER BY FromDepth;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);

            var layers = await connection.QueryAsync<LithologyLayer>(
                new CommandDefinition(sql, new { DrillHoleId = drillHoleId }, cancellationToken: cancellationToken));

            return layers.ToList();
        }

        public async Task<List<LithologyLayer>> ReplaceLithologyLayersAsync(
            string drillHoleId,
            IReadOnlyCollection<LithologyLayer> layers,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(drillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(drillHoleId));

            const string deleteSql = @"
DELETE FROM dbo.HG_LithologyLayer
WHERE  DrillHoleId = @DrillHoleId;";

            const string insertSql = @"
INSERT INTO dbo.HG_LithologyLayer
    (Id, DrillHoleId, FromDepth, ToDepth, LithologyType, [Description])
VALUES
    (@Id, @DrillHoleId, @FromDepth, @ToDepth, @LithologyType, @Description);";

            // The route owns the hole id: a layer arriving with a different one
            // would otherwise be written outside the set we just cleared and
            // orphaned there.
            var rows = layers
                .Select(layer => new
                {
                    Id = string.IsNullOrWhiteSpace(layer.Id)
                        ? Guid.NewGuid().ToString()
                        : layer.Id,
                    DrillHoleId = drillHoleId,
                    layer.FromDepth,
                    layer.ToDepth,
                    layer.LithologyType,
                    layer.Description,
                })
                .ToList();

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var transaction = connection.BeginTransaction();

            try
            {
                await connection.ExecuteAsync(new CommandDefinition(
                    deleteSql,
                    new { DrillHoleId = drillHoleId },
                    transaction,
                    cancellationToken: cancellationToken));

                if (rows.Count > 0)
                {
                    await connection.ExecuteAsync(new CommandDefinition(
                        insertSql,
                        rows,
                        transaction,
                        cancellationToken: cancellationToken));
                }

                transaction.Commit();
            }
            catch
            {
                // Without this the delete would stand on its own and the hole
                // would come back with no lithology log at all.
                transaction.Rollback();
                throw;
            }

            return await GetLithologyLayersByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }
    }
}
