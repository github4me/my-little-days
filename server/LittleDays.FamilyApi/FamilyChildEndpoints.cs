namespace LittleDays.FamilyApi;

internal static class FamilyChildEndpoints
{
    public static void MapFamilyChildren(this WebApplication app)
    {
        var api = app.MapGroup("/v3").RequireAuthorization();
        api.AddEndpointFilter(async (context, next) =>
        {
            var admission = context.HttpContext.RequestServices.GetRequiredService<IPublicIdentityAdmission>();
            PublicIdentityAdmission.Set(context.HttpContext,
                await admission.AdmitAsync(context.HttpContext.User, context.HttpContext.RequestAborted));
            return await next(context);
        });
        api.MapGet("/capabilities", (FamilyService service) => service.ChildCapabilities())
            .WithName("GetFamilyChildrenCapabilities").WithSummary("Read multi-child availability");
        api.MapPost("/families", async (HttpContext context, CreateMultiChildFamilyRequest request, FamilyService service, CancellationToken ct) =>
            Results.Json(await service.CreateMultiChildFamily(PublicIdentityAdmission.Get(context), request, ct), FamilyAvailability.SnapshotJson))
            .RequireRateLimiting("sensitive").WithName("CreateMultiChildFamily").WithSummary("Create a family with reviewed child data");

        var children = api.MapGroup("/families/{familyId:guid}/children");
        children.MapGet("", (Guid familyId, HttpContext context, FamilyService service, CancellationToken ct) =>
            service.Children(PublicIdentityAdmission.Get(context), familyId, ct))
            .WithName("GetFamilyChildren").WithSummary("Read the family child directory");
        children.MapPost("", (Guid familyId, HttpContext context, CreateFamilyChildRequest request, FamilyService service, CancellationToken ct) =>
            service.CreateChild(PublicIdentityAdmission.Get(context), familyId, request, ct))
            .RequireRateLimiting("sensitive").WithName("CreateFamilyChild").WithSummary("Add a child to the family");
        children.MapPost("/{childId:guid}/profile", (Guid familyId, Guid childId, HttpContext context, UpdateFamilyChildRequest request,
            FamilyService service, CancellationToken ct) =>
            service.UpdateChild(PublicIdentityAdmission.Get(context), familyId, childId, request, ct))
            .WithName("UpdateFamilyChildProfile").WithSummary("Update one child's profile");
        children.MapPost("/{childId:guid}/archive", (Guid familyId, Guid childId, HttpContext context, ArchiveFamilyChildRequest request,
            FamilyService service, CancellationToken ct) =>
            service.ArchiveChild(PublicIdentityAdmission.Get(context), familyId, childId, request, ct))
            .RequireRateLimiting("sensitive").WithName("ArchiveFamilyChild").WithSummary("Archive or restore a child's records");
        children.MapGet("/{childId:guid}/snapshot", async (Guid familyId, Guid childId, HttpContext context, FamilyService service, CancellationToken ct) =>
            Conditional(context, await service.ConditionalChildSnapshot(PublicIdentityAdmission.Get(context), familyId, childId,
                context.Request.Headers.IfNoneMatch.ToString(), ct)))
            .WithFamilySyncDiagnostics(FamilySyncOperation.FullSnapshot)
            .WithName("GetFamilyChildSnapshot").WithSummary("Read all records for one child")
            .Produces<FamilyChildSnapshot>().Produces(StatusCodes.Status304NotModified);
        children.MapGet("/{childId:guid}/sleep-feed-snapshot", async (Guid familyId, Guid childId, HttpContext context, FamilyService service, CancellationToken ct) =>
            Conditional(context, await service.ConditionalChildSleepFeed(PublicIdentityAdmission.Get(context), familyId, childId,
                context.Request.Headers.IfNoneMatch.ToString(), ct)))
            .WithFamilySyncDiagnostics(FamilySyncOperation.SleepFeedSnapshot)
            .WithName("GetFamilyChildSleepFeedSnapshot").WithSummary("Read sleep and feeding records for one child")
            .Produces<FamilyChildSleepFeedSnapshot>().Produces(StatusCodes.Status304NotModified);
        children.MapPost("/{childId:guid}/record-operations", (Guid familyId, Guid childId, HttpContext context, FamilyChildRecordOperation request,
            FamilyService service, CancellationToken ct) =>
            service.ApplyChildRecord(PublicIdentityAdmission.Get(context), familyId, childId, request, ct))
            .WithFamilySyncDiagnostics(FamilySyncOperation.RecordWrite)
            .WithName("ApplyFamilyChildRecord").WithSummary("Apply a child-scoped record operation");
    }

    private static IResult Conditional<T>(HttpContext context, ConditionalSnapshot<T> result) where T : class
    {
        context.Response.Headers.ETag = result.ETag;
        return result.Snapshot is null ? Results.StatusCode(304) : Results.Json(result.Snapshot, FamilyAvailability.SnapshotJson);
    }
}
