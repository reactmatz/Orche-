using Microsoft.AspNetCore.SignalR;

namespace Orche.Api.Hubs;

/// <summary>Live scan events. Clients join the group for a scan id and receive stage/asset/done messages.</summary>
public sealed class ScanHub : Hub
{
    public Task Subscribe(string scanId) => Groups.AddToGroupAsync(Context.ConnectionId, scanId);
    public Task Unsubscribe(string scanId) => Groups.RemoveFromGroupAsync(Context.ConnectionId, scanId);
}
