using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class GeneralInfoRepository : IGeneralInfoRepository
    {
        // NOTE: the database column is spelled CementSupplierId. The C# model
        // property is misspelled CemenetSupplierId. The alias below bridges the
        // two so the API contract is unchanged; fix both together when the
        // frontend can be updated.
        private const string SelectColumns = @"
            Id, ProjectId, DrillHoleId,
            ClientId, SubContractorId,
            CAST(HydrogeologistId AS nvarchar(32)) AS HydrogeologistId,
            CAST(SupervisorId     AS nvarchar(32)) AS SupervisorId,
            RigId, FinalDepthInstruction, DiameterId, IsCoring, IsReaming,
            TopCoringDepth, BottomCoringDepth,
            ReamingDepthInstruction, ReamingDiameterId,
            NominalDiameterUpperCasing, IsCrossoverReducer, NominalDiameterLowerCasing,
            NumberOfCentraliser, ThreadType, ScreenMaterialId, ScreenSlot,
            ClayPlugType, GravelSizeId,
            UpperCasingSupplierId, CrossoverSupplierId, LowerCasingSupplierId,
            CentraliserSupplierId, ScreenSupplierId, BottomCapSupplierId, HeadCapSupplierId, ClaySupplierId,
            GravelSupplierId, CementSupplierId AS CemenetSupplierId, GelCementSupplierId";

        private readonly ISqlConnectionFactory _connectionFactory;

        public GeneralInfoRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<GeneralInfo?> GetGeneralInfoAsync(
            string holeId,
            CancellationToken cancellationToken = default)
        {
            var sql = $@"
                SELECT {SelectColumns}
                FROM    dbo.HG_GeneralInfo
                WHERE   DrillHoleId = @HoleId;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            return await connection.QuerySingleOrDefaultAsync<GeneralInfo>(
                new CommandDefinition(sql, new { HoleId = holeId }, cancellationToken: cancellationToken));
        }

        public async Task<GeneralInfo> SaveGeneralInfo(
            GeneralInfo generalInfo,
            CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(generalInfo.DrillHoleId))
                throw new ArgumentException("DrillHoleId is required.", nameof(generalInfo));

            if (string.IsNullOrWhiteSpace(generalInfo.Id))
                generalInfo.Id = Guid.NewGuid().ToString();

            // Upsert keyed on DrillHoleId (one general info per hole).
            const string sql = @"
                MERGE dbo.HG_GeneralInfo AS t
                USING (SELECT @DrillHoleId AS DrillHoleId) AS s
                    ON t.DrillHoleId = s.DrillHoleId
                WHEN MATCHED THEN UPDATE SET
                    ProjectId                  = @ProjectId,
                    ClientId                   = @ClientId,
                    SubContractorId            = @SubContractorId,                    
                    HydrogeologistId           = TRY_CAST(@HydrogeologistId AS int),
                    SupervisorId               = TRY_CAST(@SupervisorId AS int),
                    RigId                      = @RigId,
                    FinalDepthInstruction      = @FinalDepthInstruction,
                    DiameterId                 = @DiameterId,
                    IsCoring                   = @IsCoring,
                    IsReaming                  = @IsReaming,
                    TopCoringDepth             = @TopCoringDepth,
                    BottomCoringDepth          = @BottomCoringDepth,
                    ReamingDepthInstruction    = @ReamingDepthInstruction,
                    ReamingDiameterId          = @ReamingDiameterId,
                    NominalDiameterUpperCasing = @NominalDiameterUpperCasing,
                    IsCrossoverReducer         = @IsCrossoverReducer,
                    NominalDiameterLowerCasing = @NominalDiameterLowerCasing,
                    NumberOfCentraliser        = @NumberOfCentraliser,
                    ThreadType                 = @ThreadType,
                    ScreenMaterialId           = @ScreenMaterialId,
                    ScreenSlot                 = @ScreenSlot,
                    ClayPlugType               = @ClayPlugType,
                    GravelSizeId               = @GravelSizeId,
                    UpperCasingSupplierId      = @UpperCasingSupplierId,
                    CrossoverSupplierId        = @CrossoverSupplierId,
                    LowerCasingSupplierId      = @LowerCasingSupplierId,
                    CentraliserSupplierId      = @CentraliserSupplierId,
                    ScreenSupplierId           = @ScreenSupplierId,
                    BottomCapSupplierId        = @BottomCapSupplierId,
                    HeadCapSupplierId          = @HeadCapSupplierId,
                    ClaySupplierId             = @ClaySupplierId,
                    GravelSupplierId           = @GravelSupplierId,
                    CementSupplierId           = @CemenetSupplierId,
                    GelCementSupplierId        = @GelCementSupplierId,
                    ModifiedDate               = SYSUTCDATETIME()
                WHEN NOT MATCHED THEN INSERT (
                    Id, ProjectId, DrillHoleId,
                    ClientId, SubContractorId, HydrogeologistId, SupervisorId,
                    RigId, FinalDepthInstruction, DiameterId, IsCoring, IsReaming,
                    TopCoringDepth, BottomCoringDepth,
                    ReamingDepthInstruction, ReamingDiameterId,
                    NominalDiameterUpperCasing, IsCrossoverReducer, NominalDiameterLowerCasing,
                    NumberOfCentraliser, ThreadType, ScreenMaterialId, ScreenSlot,
                    ClayPlugType, GravelSizeId,
                    UpperCasingSupplierId, CrossoverSupplierId, LowerCasingSupplierId,
                    CentraliserSupplierId, ScreenSupplierId, BottomCapSupplierId, HeadCapSupplierId, ClaySupplierId,
                    GravelSupplierId, CementSupplierId, GelCementSupplierId
                ) VALUES (
                    @Id, @ProjectId, @DrillHoleId,
                    @ClientId, @SubContractorId,
                    TRY_CAST(@HydrogeologistId AS int),
                    TRY_CAST(@SupervisorId AS int),
                    @RigId, @FinalDepthInstruction, @DiameterId, @IsCoring, @IsReaming,
                    @TopCoringDepth, @BottomCoringDepth,
                    @ReamingDepthInstruction, @ReamingDiameterId,
                    @NominalDiameterUpperCasing, @IsCrossoverReducer, @NominalDiameterLowerCasing,
                    @NumberOfCentraliser, @ThreadType, @ScreenMaterialId, @ScreenSlot,
                    @ClayPlugType, @GravelSizeId,
                    @UpperCasingSupplierId, @CrossoverSupplierId, @LowerCasingSupplierId,
                    @CentraliserSupplierId, @ScreenSupplierId, @BottomCapSupplierId, @HeadCapSupplierId, @ClaySupplierId,
                    @GravelSupplierId, @CemenetSupplierId, @GelCementSupplierId
                );";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            await connection.ExecuteAsync(
                new CommandDefinition(sql, generalInfo, cancellationToken: cancellationToken));

            return await GetGeneralInfoAsync(generalInfo.DrillHoleId, cancellationToken)
                   ?? generalInfo;
        }
    }
}
