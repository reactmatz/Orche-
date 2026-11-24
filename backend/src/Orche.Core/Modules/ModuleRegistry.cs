namespace Orche.Core.Modules;

/// <summary>Holds the registered tool wrappers, keyed by name. Port of XPFarm's modules.registry.</summary>
public sealed class ModuleRegistry
{
    private readonly Dictionary<string, IScanModule> _modules = new(StringComparer.OrdinalIgnoreCase);

    public void Register(IScanModule module) => _modules[module.Name] = module;

    public IScanModule? Get(string name) => _modules.GetValueOrDefault(name);

    public IReadOnlyCollection<IScanModule> All => _modules.Values;
}
