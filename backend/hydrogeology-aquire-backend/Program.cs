using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.Negotiate;
using hydrogeology_aquire_backend.Features.Airlift;
using hydrogeology_aquire_backend.Features.Caliper;
using hydrogeology_aquire_backend.Features.CompletionInstruction;
using hydrogeology_aquire_backend.Features.DrillHole;
using hydrogeology_aquire_backend.Features.GeneralInfo;
using hydrogeology_aquire_backend.Features.InputReport;
using hydrogeology_aquire_backend.Features.LithologyLayer;
using hydrogeology_aquire_backend.Features.LogCompletion;
using hydrogeology_aquire_backend.Features.Project;
using hydrogeology_aquire_backend.Features.ReferenceData;
using hydrogeology_aquire_backend.Features.ReferenceTables;
using hydrogeology_aquire_backend.Features.TubingInstruction;
using hydrogeology_aquire_backend.Features.User;
using hydrogeology_aquire_backend.Features.WellcadImport;
using hydrogeology_aquire_backend.Infrastructure;
using hydrogeology_aquire_backend.Infrastructure.Data;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------- CORS
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? new[] { "http://localhost:5173" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("VitePolicy", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            // Windows authentication sends credentials, which a cross-origin
            // caller may only do when the policy allows it explicitly.
            .AllowCredentials();
    });
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Enums are surfaced to the frontend as their names ("UpperCasing")
        // rather than their underlying ints. The TypeScript union types
        // expect strings, and an int tells a reader nothing.
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());

        // The frontend models every optional field as `T | null`, so null is
        // meaningful and must not be dropped from the payload.
        options.JsonSerializerOptions.DefaultIgnoreCondition =
            JsonIgnoreCondition.Never;
    });

// ------------------------------------------------------- Authentication
// Windows authentication (Kerberos/NTLM). Only endpoints marked [Authorize]
// ask for it, at the moment just /api/User/Me; every other endpoint stays
// open as before, so there is deliberately no fallback policy.
builder.Services.AddAuthentication(NegotiateDefaults.AuthenticationScheme)
    .AddNegotiate();
builder.Services.AddAuthorization();

// Role and permissions shown by /api/User/Me. See AccessControlOptions.
builder.Services.Configure<AccessControlOptions>(
    builder.Configuration.GetSection(AccessControlOptions.SectionName));
builder.Services.AddSingleton<AccessControlService>();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<SqlProblemDetailsHandler>();

// ------------------------------------------------------------- OpenAPI
builder.Services.AddOpenApi(options =>
{
    // Lambda rather than an IOpenApiDocumentTransformer class on purpose: the
    // OpenApiInfo / OpenApiDocument types moved namespace between Microsoft.
    // OpenApi 1.x and 2.x, and inferred lambda parameters sidestep having to
    // name them (and guess wrong).
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "Hydrogeology Acquire API";
        document.Info.Version = "v1";
        document.Info.Description =
            "Drill hole logging API backing the Hydrogeology Acquire frontend. " +
            "Routes are grouped by the entity they serve: projects and drill " +
            "holes, the per-hole general info sheet, and the lithology, tubing, " +
            "completion and airlift records built on top of it.";

        return Task.CompletedTask;
    });
});

// ------------------------------------------------------------ Data access
builder.Services.AddSingleton<ISqlConnectionFactory, SqlConnectionFactory>();
builder.Services.AddSingleton<DatabaseSchemaReader>();

// ------------------------------------------------------------ Repositories
builder.Services.AddScoped<IProjectRepository, ProjectRepository>();
builder.Services.AddScoped<IDrillHoleRepository, DrillHoleRepository>();
builder.Services.AddScoped<IGeneralInfoRepository, GeneralInfoRepository>();
builder.Services.AddScoped<ITubingInstructionRepository, TubingInstructionRepository>();
builder.Services.AddScoped<ILithologyLayerRepository, LithologyLayerRepository>();
builder.Services.AddScoped<ICompletionInstructionRepository, CompletionInstructionRepository>();
builder.Services.AddScoped<IReferenceDataRepository, ReferenceDataRepository>();
builder.Services.AddScoped<IAirliftRepository, AirliftRepository>();
builder.Services.AddScoped<ILogCompletionRepository, LogCompletionRepository>();
builder.Services.AddScoped<IInputReportRepository, InputReportRepository>();
builder.Services.AddScoped<ICaliperRepository, CaliperRepository>();
builder.Services.AddScoped<IReferenceTableRepository, ReferenceTableRepository>();
builder.Services.AddScoped<IWellcadImportRepository, WellcadImportRepository>();

// ---------------------------------------------------------------- Services
builder.Services.AddScoped<ProjectService>();
builder.Services.AddScoped<DrillHoleService>();
builder.Services.AddScoped<GeneralInfoService>();
builder.Services.AddScoped<TubingInstructionService>();
builder.Services.AddScoped<LithologyLayerService>();
builder.Services.AddScoped<CompletionInstructionService>();
builder.Services.AddScoped<ReferenceDataService>();
builder.Services.AddScoped<AirliftService>();
builder.Services.AddScoped<LogCompletionService>();
builder.Services.AddScoped<InputReportService>();
builder.Services.AddScoped<CaliperService>();

builder.Services.AddExceptionHandler<SqlProblemDetailsHandler>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    // Serves the generated document at /openapi/v1.json.
    app.MapOpenApi();

    // Serves the interactive explorer at /swagger, reading that document.
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Hydrogeology Acquire API v1");
        options.DocumentTitle = "Hydrogeology Acquire API";
        options.RoutePrefix = "swagger";
        options.DisplayRequestDuration();
    });
}

// Returns RFC 7807 ProblemDetails instead of an empty 500 when a query fails.
app.UseExceptionHandler();
app.UseStatusCodePages();

//app.UseHttpsRedirection();

app.UseCors("VitePolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Landing on the root in development is almost always someone looking for
// the API explorer rather than a 404.
if (app.Environment.IsDevelopment())
{
    app.MapGet("/", () => Results.Redirect("/swagger"))
       .ExcludeFromDescription();
}

app.Run();

// Lets the test project start the app with WebApplicationFactory<Program>.
public partial class Program;
