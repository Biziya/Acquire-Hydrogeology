using Dapper;
using hydrogeology_aquire_backend.Infrastructure.Data;
using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Repositories
{
    public class ReferenceDataRepository : IReferenceDataRepository
    {
        private readonly ISqlConnectionFactory _connectionFactory;

        public ReferenceDataRepository(ISqlConnectionFactory connectionFactory)
        {
            _connectionFactory = connectionFactory;
        }

        public async Task<ReferenceData> GetReferenceDataAsync(CancellationToken cancellationToken = default)
        {
            // One round trip for every lookup list. Order of the result sets
            // below must match the order they are read.
            const string sql = @"
SELECT Id, Name FROM dbo.HG_REF_Client ORDER BY Name;
select LOOKUP as Id, DESCRIPTION as Name FROM QV_VS_LOOKUP_RO WHERE FIELDNAME = 'DrillCompany' and ACTIVE = 1 ORDER BY Name;
SELECT Id, Name FROM dbo.HG_REF_Supplier ORDER BY Name;
SELECT CAST(Id AS nvarchar(32))           AS Id,
       FirstName, LastName, Phone, Email,
       CAST(DepartmentId AS nvarchar(32)) AS DepartmentId,
       Position
FROM   dbo.HG_REF_Employee
ORDER  BY LastName, FirstName;
SELECT CAST(Id AS nvarchar(32)) AS Id, Name FROM dbo.HG_REF_Department ORDER BY Name;
select LOOKUP as Id, DESCRIPTION as Name FROM QV_VS_LOOKUP_RO WHERE FIELDNAME = 'DrillRig' and ACTIVE = 1 ORDER BY Name;
SELECT Id, Name FROM dbo.HG_ScreenMaterial ORDER BY Name;
SELECT Id, Name FROM dbo.HG_REF_ScreenSlot ORDER BY Name;
SELECT Id, Name FROM dbo.HG_REF_GravelSize ORDER BY Name;
SELECT Id, Name FROM dbo.HG_REF_ClayPlugType ORDER BY Name;
SELECT Id, Name FROM dbo.HG_REF_ThreadType ORDER BY Name;
-- Bit and reaming sizes, from the table the General Info foreign
-- keys actually point at. HG_REF_Diameter's 'drilling' rows were read
-- here before; they carried no Usage, so the reaming dropdown could
-- not tell a bit size from a reaming size and offered the drilling
-- list to both.
SELECT Id, Diameter, DiameterMm, LitresPerMetre, Usage
FROM   dbo.HG_DrillingDiameter
ORDER  BY SortOrder, Diameter;
SELECT Id, Label, Value, Unit, Type FROM dbo.HG_REF_Diameter ORDER BY Id;
SELECT Id, NameEn, NameMn, CaseType, Category FROM dbo.HG_REF_CasingEquipment ORDER BY Id;
SELECT Id, Name, Purpose FROM dbo.HG_REF_HoleType ORDER BY Name;
SELECT Id, Name, Category, KgPerBag, SortOrder FROM dbo.HG_CompletionPhase ORDER BY SortOrder;
SELECT Id, NominalDn, InsideMm, OutsideMm, SortOrder
FROM   dbo.HG_REF_TubingSize ORDER BY SortOrder, NominalDn;

-- Joint lengths as each supplier makes them. Stuewa casing is 5.70 m
-- and KNK's is 5.73; the client had both hardcoded as one list, so
-- half the holes could only be given the other supplier's length.
SELECT Id, Supplier, LengthM, Kind, SortOrder
FROM   dbo.HG_REF_CasingLength ORDER BY SortOrder, Supplier, LengthM;";

            using var connection = await _connectionFactory.CreateOpenConnectionAsync(cancellationToken);
            using var multi = await connection.QueryMultipleAsync(
                new CommandDefinition(sql, cancellationToken: cancellationToken));

            return new ReferenceData
            {
                Clients = (await multi.ReadAsync<Client>()).ToList(),
                SubContractors = (await multi.ReadAsync<SubContractor>()).ToList(),
                Suppliers = (await multi.ReadAsync<Supplier>()).ToList(),
                Employees = (await multi.ReadAsync<Employee>()).ToList(),
                Departments = (await multi.ReadAsync<Department>()).ToList(),
                Rigs = (await multi.ReadAsync<Rig>()).ToList(),
                ScreenMaterials = (await multi.ReadAsync<ScreenMaterial>()).ToList(),
                ScreenSlots = (await multi.ReadAsync<ScreenSlot>()).ToList(),
                GravelSizes = (await multi.ReadAsync<GravelSize>()).ToList(),
                ClayPlugTypes = (await multi.ReadAsync<ClayPlugType>()).ToList(),
                ThreadTypes = (await multi.ReadAsync<ThreadType>()).ToList(),
                DrillingDiameters = (await multi.ReadAsync<DrillingDiameter>()).ToList(),
                Diameters = (await multi.ReadAsync<Diameter>()).ToList(),
                CasingEquipments = (await multi.ReadAsync<CasingEquipment>()).ToList(),
                HoleTypes = (await multi.ReadAsync<HoleType>()).ToList(),
                CompletionPhases = (await multi.ReadAsync<CompletionPhase>()).ToList(),
                TubingSizes = (await multi.ReadAsync<TubingSize>()).ToList(),
                CasingLengths = (await multi.ReadAsync<CasingLength>()).ToList()
            };
        }
    }
}
