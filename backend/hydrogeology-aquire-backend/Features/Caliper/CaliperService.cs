namespace hydrogeology_aquire_backend.Features.Caliper
{
    public class CaliperService
    {
        private readonly ICaliperRepository _repository;

        public CaliperService(ICaliperRepository caliperRepository)
        {
            _repository = caliperRepository;
        }

        public Task<CaliperLog?> GetCaliperLogByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.GetCaliperLogByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }

        public Task<CaliperLog> SaveCaliperLogAsync(
            CaliperLog caliperLog,
            CancellationToken cancellationToken = default)
        {
            return _repository.SaveCaliperLogAsync(caliperLog, cancellationToken);
        }

        public Task<bool> DeleteCaliperLogByDrillholeIdAsync(
            string drillHoleId,
            CancellationToken cancellationToken = default)
        {
            return _repository.DeleteCaliperLogByDrillHoleIdAsync(drillHoleId, cancellationToken);
        }
    }
}
