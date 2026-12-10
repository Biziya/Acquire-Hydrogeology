using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace hydrogeology_aquire_backend.Tests.Characterization.Fakes;

/// <summary>
/// Every repository call a fake received, in order, with its arguments
/// serialized at the moment of the call (so later mutation cannot change
/// what was recorded). Cancellation tokens are left out.
/// </summary>
public sealed class CallLog
{
    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() },
        DefaultIgnoreCondition = JsonIgnoreCondition.Never,
    };

    private readonly List<JsonObject> _calls = new();
    private readonly object _gate = new();

    public void Add(string repository, string method, params object?[] args)
    {
        var arguments = new JsonArray();
        foreach (var arg in args)
        {
            arguments.Add(arg is null ? null : JsonSerializer.SerializeToNode(arg, arg.GetType(), JsonOptions));
        }

        var call = new JsonObject
        {
            ["repository"] = repository,
            ["method"] = method,
            ["args"] = arguments,
        };

        lock (_gate) _calls.Add(call);
    }

    public void Clear()
    {
        lock (_gate) _calls.Clear();
    }

    /// <summary>The calls so far. Sorted when the caller made them concurrently.</summary>
    public JsonArray ToJson(bool sort)
    {
        List<JsonObject> copy;
        lock (_gate) copy = _calls.ToList();

        IEnumerable<JsonObject> ordered = sort
            ? copy.OrderBy(call => call.ToJsonString(), StringComparer.Ordinal)
            : copy;

        return new JsonArray(ordered.Select(call => (JsonNode)call.DeepClone()).ToArray());
    }
}
