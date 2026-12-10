using hydrogeology_aquire_backend.Models;

namespace hydrogeology_aquire_backend.IRepositories
{
    public interface IAirliftRepository
    {
        /// <summary>All saved sessions for one hole, most recent first.</summary>
        Task<IReadOnlyList<AirliftReportSummary>> ListAirliftReportsByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default);

        /// <summary>Find exactly one session by its globally unique Id.</summary>
        Task<AirliftReport?> GetAirliftReportByIdAsync(
            string reportId, CancellationToken cancellationToken = default);

        /// <summary>Compatibility: return the latest session for the hole.</summary>
        Task<AirliftReport?> GetAirliftReportByDrillHoleIdAsync(
            string drillHoleId, CancellationToken cancellationToken = default);

        /// <summary>Delete exactly one session and its steps, but never Input Report data.</summary>
        Task<bool> DeleteAirliftReportAsync(string reportId, string drillHoleId,
            CancellationToken cancellationToken = default);

        /// <summary>Insert or update by report Id and replace ONLY that session's steps.</summary>
        Task<AirliftReport> SaveAirliftReportAsync(
            AirliftReport airliftReport, CancellationToken cancellationToken = default);
    }
}
