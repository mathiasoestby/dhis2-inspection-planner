import React, { useEffect, useState } from "react";
import { useDataQuery } from "@dhis2/app-runtime";
import { AlertBar, AlertStack, colors, IconError16, spacers } from "@dhis2/ui";
import {
    Box,
    Button,
    Card,
    Chip,
    CircularLoader,
    DataTable,
    DataTableHead,
    DataTableRow,
    DataTableColumnHeader,
    DataTableBody,
    DataTableCell,
    InputField,
    NoticeBox,
    Tag,
    Divider,
    Pagination,
} from "@dhis2/ui";

const PAGE_SIZE = 20;

// Split queries for better partial loading / independent refetching
const clustersQuery = {
    clusters: {
        resource: "organisationUnits/Bp3y61WbHwn",
        params: {
            fields: "name,children[name,id,geometry,dataSets[name,id],parent[id, name],programs[name,id]]",
            paging: false, // TODO: Implement paging
        },
    },
};

const inspectionsQuery = {
    events: {
        resource: "tracker/events", // Deliberate error for testing
        params: {
            orgUnitMode: "CHILDREN",
            orgUnit: "Jj1IUjjPaWf",
            program: "UxK2o06ScIe",
            fields: "event,status,orgUnit,occurredAt",
            order: "occurredAt:desc",
            paging: false, // TODO: Implement paging
        },
    },
};

export default function PlannerView({ onStartInspection }) {
    // Two separate queries so we can render organisation units even if events
    // are still loading or fail independently.
    const {
        loading: loadingClusters,
        error: errorClusters,
        data: clustersData,
    } = useDataQuery(clustersQuery);

    const {
        loading: loadingInspections,
        error: errorInspections,
        data: inspectionsData,
        fetching: fetchingInspections,
        refetch: refetchInspections,
    } = useDataQuery(inspectionsQuery);

    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const pageSize = PAGE_SIZE;

    if (loadingClusters)
        return (
            <Box align="center" justify="center" height="80vh">
                <CircularLoader large />
            </Box>
        );

    if (errorClusters)
        return (
            <NoticeBox title="Error loading school data">
                Could not load school data: {errorClusters.message}
            </NoticeBox>
        );

    const inspections = inspectionsData?.events?.events || [];

    // Build index: inspections grouped by orgUnit
    const inspectionsByOrg = inspections.reduce((acc, ev) => {
        const key = ev.orgUnit;
        if (!key) return acc;
        if (!acc[key]) acc[key] = [];
        acc[key].push(ev);
        return acc;
    }, {});

    // Helper to compute status.
    const computeStatus = (lastInspection) => {
        // Assumptions:
        // - If no lastInspection => Critical
        // - If lastInspection.status === 'ACTIVE', => Incomplete
        // - If lastInspection occurred more than 365 days ago => Overdue
        // - Otherwise OK
        if (!lastInspection) return "Critical";
        if (lastInspection.status?.toLowerCase() === "active")
            return "Incomplete";
        if (lastInspection.occurredAt) {
            const days = Math.floor(
                (Date.now() - new Date(lastInspection.occurredAt)) /
                    (1000 * 60 * 60 * 24)
            );
            if (days > 365) return "Overdue";
        }
        return "OK";
    };

    const children = clustersData?.clusters?.children || [];

    const enriched = children.map((child) => {
        const lastEvent = inspectionsByOrg[child.id]?.[0];
        // pick most recent event

        return {
            id: child.id,
            name: child.name,
            parent: child.parent?.name || "N/A",
            lastInspection: lastEvent?.occurredAt
                ? new Date(lastEvent.occurredAt).toLocaleString("en-GB", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                      year: "2-digit",
                  })
                : null,
            status: computeStatus(lastEvent),
        };
    });

    // Filtrering
    const filtered = enriched.filter((s) => {
        const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
        const matchFilter =
            filter === "all" ? true : s.status.toLowerCase() === filter;
        return matchSearch && matchFilter;
    });

    // Paging
    const totalPages = Math.ceil(filtered.length / pageSize);
    const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

    return (
        <Box
            padding="24px"
            background="var(--colors-grey100)"
            height="calc(100vh - 80px)"
            overflowY="auto"
        >
            <Card padding="24px" elevation="medium">
                <Box
                    display="flex"
                    justify="space-between"
                    alignItems="center"
                    marginBottom="24px"
                >
                    <Box display="flex" gap="8px">
                        {["all", "critical", "overdue", "incomplete", "ok"].map(
                            (f) => (
                                <Chip
                                    key={f}
                                    dense
                                    selected={filter === f}
                                    onClick={() => {
                                        setFilter(f);
                                        setPage(1);
                                    }}
                                >
                                    {f.charAt(0).toUpperCase() + f.slice(1)}
                                </Chip>
                            )
                        )}
                    </Box>

                    <InputField
                        label="Search"
                        placeholder="Search school..."
                        value={search}
                        onChange={({ value }) => {
                            setSearch(value);
                            setPage(1);
                        }}
                        dense
                        width="260px"
                    />
                </Box>

                <Divider margin="16px 0" />

                <DataTable>
                    <DataTableHead>
                        <DataTableRow>
                            <DataTableColumnHeader>Name</DataTableColumnHeader>
                            <DataTableColumnHeader>
                                Parent District
                            </DataTableColumnHeader>
                            <DataTableColumnHeader>
                                Last Inspection
                            </DataTableColumnHeader>
                            <DataTableColumnHeader>
                                Status
                            </DataTableColumnHeader>
                            <DataTableColumnHeader>
                                Action
                            </DataTableColumnHeader>
                        </DataTableRow>
                    </DataTableHead>

                    <DataTableBody>
                        {paginated.map((school, index) => (
                            <DataTableRow
                                key={school.id}
                                style={{
                                    backgroundColor:
                                        index % 2 === 0 ? "#fff" : "#f7f9fa",
                                }}
                            >
                                <DataTableCell>{school.name}</DataTableCell>
                                <DataTableCell>{school.parent}</DataTableCell>
                                <DataTableCell>
                                    {(loadingInspections ||
                                        fetchingInspections) && (
                                        <CircularLoader small />
                                    )}
                                    {errorInspections && (
                                        <Tag
                                            negative
                                            bold
                                            icon={<IconError16 />}
                                        ></Tag>
                                    )}
                                    {inspectionsData &&
                                        !fetchingInspections && (
                                            <span
                                                style={{
                                                    color: school.lastInspection
                                                        ? colors.grey900
                                                        : colors.red700,
                                                }}
                                            >
                                                {school.lastInspection ||
                                                    "Not inspected"}
                                            </span>
                                        )}
                                </DataTableCell>
                                <DataTableCell>
                                    {school.status === "Critical" && (
                                        <Tag negative>Critical</Tag>
                                    )}
                                    {school.status === "Overdue" && (
                                        <Tag neutral>Overdue</Tag>
                                    )}
                                    {school.status === "Incomplete" && (
                                        <Tag bold>Incomplete</Tag>
                                    )}
                                    {school.status === "OK" && (
                                        <Tag positive>OK</Tag>
                                    )}
                                </DataTableCell>
                                <DataTableCell>
                                    <Box margin={spacers.dp4}>
                                        <Button
                                            onClick={() =>
                                                onStartInspection(school)
                                            }
                                        >
                                            Start inspection
                                        </Button>
                                    </Box>
                                </DataTableCell>
                            </DataTableRow>
                        ))}
                    </DataTableBody>
                </DataTable>

                <Box marginTop="16px" display="flex" justify="center">
                    <Pagination
                        page={page}
                        pageCount={totalPages}
                        pageSize={pageSize}
                        total={filtered.length}
                        onPageChange={(next) => setPage(next)}
                        onPageSizeChange={() => {}}
                    />
                </Box>
            </Card>
            <AlertStack>
                {errorInspections && (
                    <AlertBar
                        critical
                        actions={[
                            {
                                label: "Reload inspections",
                                onClick: refetchInspections,
                            },
                        ]}
                    >
                        Could not get inspection data:{" "}
                        {errorInspections.message || "Unknown error"}
                    </AlertBar>
                )}
            </AlertStack>
        </Box>
    );
}
