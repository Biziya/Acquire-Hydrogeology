using hydrogeology_aquire_backend.IRepositories;
using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.Services
{
    public class LogCompletionService
    {
        private readonly ILogCompletionRepository _repository;

        public LogCompletionService(ILogCompletionRepository logCompletionRepository)
        {
            _repository = logCompletionRepository;
        }

        public Task<LogCompletion?> GetLogCompletionByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetLogCompletionByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<LogCompletion> SaveLogCompletionAsync(
            LogCompletion logCompletion,
            CancellationToken cancellationToken = default)
        {
            return _repository.SaveLogCompletionAsync(logCompletion, cancellationToken);
        }
    }
}
