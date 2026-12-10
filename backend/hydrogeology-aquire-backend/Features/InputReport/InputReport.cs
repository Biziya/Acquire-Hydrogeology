namespace hydrogeology_aquire_backend.Features.InputReport
{
    /// <summary>
    /// Input report for a drill hole: the depths read off the logging run, the
    /// drilling summary, the development runs, any extra work the customer
    /// asked for, and the invoice criteria. One report per hole.
    /// </summary>
    public class InputReport
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string DrillHoleId { get; set; } = string.Empty;

        // WellCAD information ------------------------------------------------

        public decimal? CementPlugTopM { get; set; }
        public decimal? ClayPlugTopM { get; set; }
        public decimal? GravelTopM { get; set; }
        public decimal? TopScreenRealisedM { get; set; }
        public decimal? BottomScreenRealisedM { get; set; }

        // Drilling summary ---------------------------------------------------

        public DateTime? DrillingStartDateTime { get; set; }
        public DateTime? DrillingEndDateTime { get; set; }
        public decimal? FinalDepthM { get; set; }

        public decimal? CementPlugDensity { get; set; }
        public decimal? GelCementDensity { get; set; }
        public decimal? HeadCementDensity { get; set; }

        public decimal? CirculationVolumeM3 { get; set; }
        public string WaterQualityAfterCirculation { get; set; } = string.Empty;

        // Invoice ------------------------------------------------------------

        public bool RefusalOrPenaltyCriteria { get; set; }
        public bool PenaltyLateDailyReport { get; set; }
        public bool RefusalPoorSetting { get; set; }

        public decimal? SupplyOfCementTon { get; set; }
        public DateTime? AcceptanceDate { get; set; }
        public decimal? DeviationScreenM { get; set; }
        /* The geophysical run made after completion. */
        public DateTime? LoggingPhase4Date { get; set; }
        public decimal? LoggingPhase4Spr { get; set; }
        public decimal? LoggingPhase4Dll3 { get; set; }

        public List<InputReportDevelopment> Developments { get; set; } = new();

        public List<InputReportAdditionalWork> AdditionalWork { get; set; } = new();
    }

    /// <summary>
    /// One development run. Duration is End - Start, derived on read rather
    /// than stored.
    /// </summary>
    public class InputReportDevelopment
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string InputReportId { get; set; } = string.Empty;

        public int Sequence { get; set; }

        public DateTime? Date { get; set; }
        public TimeSpan? StartTime { get; set; }
        public TimeSpan? EndTime { get; set; }

        public string DevelopmentType { get; set; } = string.Empty;

        public decimal? PressureBar { get; set; }
        public decimal? ColumnDepthM { get; set; }
        public decimal? FlowRateM3h { get; set; }

        public string WaterQuality { get; set; } = string.Empty;

        /// <summary>Electrical conductivity, mS/cm.</summary>
        public decimal? EcMsCm { get; set; }
        public decimal? Ph { get; set; }
        /// <summary>Water temperature, degrees Celsius.</summary>
        public decimal? TemperatureC { get; set; }
        public decimal? DecenterM { get; set; }
    }

    /// <summary>Work requested by the customer beyond the scope of the job.</summary>
    public class InputReportAdditionalWork
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string InputReportId { get; set; } = string.Empty;

        public int Sequence { get; set; }

        public string Task { get; set; } = string.Empty;

        public DateTime? Date { get; set; }
        public DateTime? StartDateTime { get; set; }
        public DateTime? EndDateTime { get; set; }
    }
}
