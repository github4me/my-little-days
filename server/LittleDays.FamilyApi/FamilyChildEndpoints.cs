namespace LittleDays.FamilyApi;

internal static class FamilyChildEndpoints
{
    public static void MapFamilyChildren(this WebApplication app)
    {
        var api = app.MapGroup("/v3").RequireAuthorization();
        api.AddEndpointFilter(async (context, next) =>
        {
            await PublicIdentityAdmission.AdmitRequestAsync(context.HttpContext);
            return await next(context);
        });
        api.MapGet("/capabilities", (FamilyService service) => service.ChildCapabilities())
            .WithName("GetFamilyChildrenCapabilities").WithSummary("Read multi-child availability");
        // V3 callers always understand care schema 2, so no header negotiation applies here.
        api.MapPost("/families", async (HttpContext context, CreateMultiChildFamilyRequest request, FamilyService service, CancellationToken ct) =>
        {
            var result = await service.CreateMultiChildFamily(PublicIdentityAdmission.Get(context), request, ct);
            return Results.Json(result with { Primary = result.Primary with { Snapshot = result.Primary.Snapshot.ForCareSchema(2) } },
                FamilyAvailability.SnapshotJson);
        })
            .RequireRateLimiting("sensitive").WithName("CreateFamilyWithChildren")
            .WithSummary("Create a family from every reviewed child on the device")
            .Produces<CreateMultiChildFamilyResult>();
        var children = api.MapGroup("/families/{familyId:guid}/children");
        children.MapGet("", (Guid familyId, HttpContext context, FamilyService service, CancellationToken ct) =>
            service.Children(PublicIdentityAdmission.Get(context), familyId, ct))
            .WithMetadata(AdmissionReadCache.Allowed)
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
        children.MapPost("/{childId:guid}/delete", (Guid familyId, Guid childId, HttpContext context, DeleteFamilyChildRequest request,
            FamilyService service, CancellationToken ct) =>
            service.DeleteChild(PublicIdentityAdmission.Get(context), familyId, childId, request, ct))
            .RequireRateLimiting("sensitive").WithMetadata(VerifiedSignIn.Required).WithName("DeleteFamilyChild").WithSummary("Permanently delete a child and its records");
        children.MapGet("/{childId:guid}/snapshot", async (Guid familyId, Guid childId, HttpContext context, FamilyService service, CancellationToken ct) =>
            Conditional(context, await service.ConditionalChildSnapshot(PublicIdentityAdmission.Get(context), familyId, childId,
                context.Request.Headers.IfNoneMatch.ToString(), ct)))
            .WithMetadata(AdmissionReadCache.Allowed)
            .WithFamilySyncDiagnostics(FamilySyncOperation.FullSnapshot)
            .WithName("GetFamilyChildSnapshot").WithSummary("Read all records for one child")
            .Produces<FamilyChildSnapshot>().Produces(StatusCodes.Status304NotModified);
        children.MapGet("/{childId:guid}/sleep-feed-snapshot", async (Guid familyId, Guid childId, HttpContext context, FamilyService service, CancellationToken ct) =>
            Conditional(context, await service.ConditionalChildSleepFeed(PublicIdentityAdmission.Get(context), familyId, childId,
                context.Request.Headers.IfNoneMatch.ToString(), ct)))
            .WithMetadata(AdmissionReadCache.Allowed)
            .WithFamilySyncDiagnostics(FamilySyncOperation.SleepFeedSnapshot)
            .WithName("GetFamilyChildSleepFeedSnapshot").WithSummary("Read sleep and feeding records for one child")
            .Produces<FamilyChildSleepFeedSnapshot>().Produces(StatusCodes.Status304NotModified);
        children.MapGet("/{childId:guid}/avatar", (Guid familyId, Guid childId, HttpContext context, FamilyService service, CancellationToken ct) =>
            service.ChildAvatar(PublicIdentityAdmission.Get(context), familyId, childId, ct))
            .WithName("GetFamilyChildAvatar").WithSummary("Read the portrait for one active child")
            .Produces<FamilyChildAvatar>().Produces(403).Produces(404).Produces(409);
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
