using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class InputReportService
    {
        private readonly IInputReportRepository _repository;

        public InputReportService(IInputReportRepository inputReportRepository)
        {
            _repository = inputReportRepository;
        }

        public Task<InputReport?> GetInputReportByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetInputReportByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<InputReport> SaveInputReportAsync(
            InputReport inputReport,
            CancellationToken cancellationToken = default)
        {
            return _repository.SaveInputReportAsync(inputReport, cancellationToken);
        }
    }
}
