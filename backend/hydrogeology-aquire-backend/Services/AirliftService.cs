using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class AirliftService
    {
        private readonly IAirliftRepository _repository;

        public AirliftService(IAirliftRepository airliftRepository)
        {
            _repository = airliftRepository;
        }

        public Task<IReadOnlyList<AirliftReportSummary>> ListAirliftReportsByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default)
        {
            return _repository.ListAirliftReportsByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<AirliftReport?> GetAirliftReportByIdAsync(
            string reportId, CancellationToken cancellationToken = default)
        {
            return _repository.GetAirliftReportByIdAsync(reportId, cancellationToken);
        }

        public Task<AirliftReport?> GetAirliftReportByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetAirliftReportByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<bool> DeleteAirliftReportAsync(string reportId, string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.DeleteAirliftReportAsync(reportId, drillHoleId, cancellationToken);
        }

        public Task<AirliftReport> SaveAirliftReportAsync(
            AirliftReport airliftReport,
            CancellationToken cancellationToken = default)
        {
            return _repository.SaveAirliftReportAsync(airliftReport, cancellationToken);
        }
    }
}
