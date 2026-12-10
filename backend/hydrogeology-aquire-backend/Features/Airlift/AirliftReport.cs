namespace hydrogeology_aquire_backend.Features.Airlift
{
    /// <summary>
    /// Airlift development sheet for a drill hole: the conditions the hole was
    /// in before and after development (<see cref="Header"/>), the timed
    /// start/stop rows worked through on the rig (<see cref="Steps"/>), and the
    /// handover measurements taken at the end (<see cref="Reception"/>).
    /// One sheet per drill hole.
    /// </summary>
    public class AirliftReport
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string DrillHoleId { get; set; } = string.Empty;

        public AirliftHeader Header { get; set; } = new();

        public List<AirliftStep> Steps { get; set; } = new();

        public AirliftReception Reception { get; set; } = new();
    }

    /// <summary>
    /// Conditions recorded before development starts and after it finishes.
    /// </summary>
    public class AirliftHeader
    {
        /// <summary>HG_REF_AirliftType.Id: SINGLE or DOUBLE.</summary>
        public string AirliftTypeId { get; set; } = "DOUBLE";

        /// <summary>Sheet date, as an ISO yyyy-MM-dd string.</summary>
        public string Date { get; set; } = string.Empty;

        public string WellId { get; set; } = string.Empty;

        /// <summary>Height of the casing above ground level, in metres.</summary>
        public decimal? StickUpM { get; set; }

        public decimal? StaticLevelBeforeM { get; set; }
        public decimal? StaticLevelAfterM { get; set; }

        public decimal? ScreenTopM { get; set; }
        public decimal? ScreenBottomM { get; set; }

        public decimal? TheoreticalDepthM { get; set; }

        public decimal? HoleDepthBeforeM { get; set; }
        public decimal? HoleDepthAfterM { get; set; }

        public AirliftPipe Casing { get; set; } = new() { Role = "casing" };
        public AirliftPipe Screen { get; set; } = new() { Role = "screen" };

        public AirliftColumn AirColumn { get; set; } = new() { Kind = "air" };
        public AirliftColumn WaterColumn { get; set; } = new() { Kind = "water" };

        public string CompressorType { get; set; } = string.Empty;
    }

    /// <summary>Casing or screen pipe fitted in the hole during development.</summary>
    public class AirliftPipe
    {
        /// <summary>Either "casing" or "screen".</summary>
        public string Role { get; set; } = string.Empty;

        public string Type { get; set; } = string.Empty;

        public decimal? InsideDiameterMm { get; set; }
    }

    /// <summary>Air or water column run into the hole during development.</summary>
    public class AirliftColumn
    {
        /// <summary>Either "air" or "water".</summary>
        public string Kind { get; set; } = string.Empty;

        public bool IsUsed { get; set; }

        public string Type { get; set; } = string.Empty;

        public decimal? DiameterMm { get; set; }
        public decimal? DepthM { get; set; }
    }

    /// <summary>
    /// One row of the development table. Only the starting hour is stored; the
    /// "to" hour shown on screen is the starting hour of the following row.
    /// </summary>
    public class AirliftStep
    {
        public string Id { get; set; } = Guid.NewGuid().ToString();

        public string AirliftReportId { get; set; } = string.Empty;

        /// <summary>Position of the row on the paper sheet, 1 based.</summary>
        public int Sequence { get; set; }

        /// <summary>Either "start" or "stop".</summary>
        public string Kind { get; set; } = string.Empty;

        public string Label { get; set; } = string.Empty;

        /// <summary>Start of the row, as an HH:mm string.</summary>
        public string FromTime { get; set; } = string.Empty;

        public decimal? PressureBar { get; set; }

        /// <summary>Duration of the row, in minutes.</summary>
        public int? TimeMinutes { get; set; }

        /// <summary>Flow rate Q, in cubic metres per hour.</summary>
        public decimal? FlowRateM3h { get; set; }

        /// <summary>Air flow rate (m³/h), independent of the water flow rate.</summary>
        public decimal? AirFlowRateM3h { get; set; }

        // Development step measurements (START and STOP).
        public decimal? Ph { get; set; }
        public decimal? EcMsCm { get; set; }
        public decimal? TemperatureC { get; set; }

        public string WaterQuality { get; set; } = string.Empty;
        public string SampleNumber { get; set; } = string.Empty;
        public string Observation { get; set; } = string.Empty;
    }

    /// <summary>Handover measurements and signatures taken once development ends.</summary>
    public class AirliftReception
    {
        public decimal? FinalDepthM { get; set; }
        public decimal? ReceptionFlowRateM3h { get; set; }

        public string WaterQuality { get; set; } = string.Empty;

        /// <summary>Specific capacity after development.</summary>
        public string SprAfterDevelopment { get; set; } = string.Empty;

        public int? SupervisorId { get; set; }
        public string Supervisor { get; set; } = string.Empty;
        public string CompressorOperator { get; set; } = string.Empty;
        public string Hydrogeologist { get; set; } = string.Empty;
        public int? HydrogeologistId { get; set; }
    }
}
