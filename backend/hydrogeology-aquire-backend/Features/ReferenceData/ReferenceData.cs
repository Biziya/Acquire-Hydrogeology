using hydrogeology_aquire_backend.Features.ReferenceData.Models;

namespace hydrogeology_aquire_backend.Features.ReferenceData
{
    /// <summary>
    /// Aggregate of every lookup list the UI needs to populate its dropdowns,
    /// returned in a single round trip.
    /// </summary>
    public class ReferenceData
    {
        public List<Client> Clients { get; set; } = new();
        public List<SubContractor> SubContractors { get; set; } = new();
        public List<Supplier> Suppliers { get; set; } = new();
        public List<Employee> Employees { get; set; } = new();
        public List<Department> Departments { get; set; } = new();
        public List<Rig> Rigs { get; set; } = new();
        public List<ScreenMaterial> ScreenMaterials { get; set; } = new();
        public List<ScreenSlot> ScreenSlots { get; set; } = new();
        public List<GravelSize> GravelSizes { get; set; } = new();
        public List<ClayPlugType> ClayPlugTypes { get; set; } = new();
        public List<ThreadType> ThreadTypes { get; set; } = new();
        public List<DrillingDiameter> DrillingDiameters { get; set; } = new();
        public List<Diameter> Diameters { get; set; } = new();
        public List<CasingEquipment> CasingEquipments { get; set; } = new();
        public List<CoordinateSystem> CoordinateSystems { get; set; } = new();
        public List<HoleType> HoleTypes { get; set; } = new();

        /// <summary>
        /// Vocabulary the completion log and both report pages group by.
        /// </summary>
        public List<CompletionPhase> CompletionPhases { get; set; } = new();

        /// <summary>
        /// Nominal DN to inside and outside diameter. The sheets look the
        /// OD up from the DN (Completion_Instru!Q8), and every casing
        /// volume is computed from the OD, so this is not cosmetic.
        /// </summary>
        public List<TubingSize> TubingSizes { get; set; } = new();
        public List<CasingLength> CasingLengths { get; set; } = new();
    }
}
