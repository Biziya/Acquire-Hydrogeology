using static hydrogeology_aquire_backend.Infrastructure.Enums;

namespace hydrogeology_aquire_backend.Features.ReferenceData.Models
{
    public class CasingEquipment
    {
        public string Id { get; set; } = string.Empty;
        public string NameEn { get; set; } = string.Empty;
        public string NameMn { get; set; } = string.Empty;
        public CasingCaseType CaseType { get; set; }
        public CasingCategory Category { get; set; }
    }
}
