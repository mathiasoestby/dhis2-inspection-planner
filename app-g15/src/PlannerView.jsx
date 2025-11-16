import React, { use, useEffect, useState } from "react";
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
const clusterQuery = {
    children: {
        resource: "organisationUnits/Bp3y61WbHwn/children", //Jj1IUjjPaWf
        params: ({ pageSize, page, filter }) => ({
            pageSize,
            page,
            filter,
            order: "name:asc",
            fields: ["name", "id", "parent[id, name]"],
        }),
    },
};

const inspectionsQuery = {
    events: {
        resource: "tracker/events", // Deliberate error for testing
        params: {
            orgUnitMode: "CHILDREN",
            orgUnit: "Jj1IUjjPaWf",
            program: "UxK2o06ScIe",
            fields: ["event", "status", "orgUnit", "occurredAt"],
            order: "occurredAt:desc",
            paging: false, // TODO: Implement paging
        },
    },
};

export default function PlannerView({ onStartInspection }) {
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [search, setSearch] = useState("");

    const namefilter = search ? `name:ilike:${search}` : undefined;

    // Two separate queries so we can render organisation units even if events
    // are still loading or fail independently.
    const {
        loading: loadingCluster,
        error: errorCluster,
        data: clusterData,
        fetching: fetchingCluster,
        refetch: refetchCluster,
    } = useDataQuery(clusterQuery, {
        variables: { pageSize: pageSize, page: page, filter: namefilter },
        onComplete: () => console.log("Cluster data queried"),
    });

    const {
        loading: loadingInspections,
        error: errorInspections,
        data: inspectionsData,
        fetching: fetchingInspections,
        refetch: refetchInspections,
    } = useDataQuery(inspectionsQuery, {
        onComplete: () => console.log("Inspections data queried"),
    });

    useEffect(() => {
        const t = setTimeout(
            () =>
                refetchCluster({
                    pageSize: pageSize,
                    page: page,
                    filter: namefilter,
                }),
            150
        ); // 300ms debounce
        return () => clearTimeout(t);
    }, [search]);

    if (loadingCluster && !fetchingCluster)
        return (
            <Box align="center" justify="center" height="80vh">
                <CircularLoader large />
            </Box>
        );

    if (errorCluster)
        return (
            <NoticeBox error title="Error loading school data">
                Could not load school data: {errorCluster.message}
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

    const children = clusterData?.children?.organisationUnits || [];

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
                : "Not inspected",
            status: computeStatus(lastEvent),
        };
    });

    // Paging
    const handlePageChange = (next) => {
        setPage(next);
        refetchCluster({ pageSize: pageSize, page: next, filter: namefilter });
    };

    const handlePageSizeChange = (newSize) => {
        setPageSize(newSize);
        setPage(1);
        refetchCluster({ pageSize: newSize, page: 1, filter: namefilter });
    };

    const totalPages = clusterData?.children?.pager?.pageCount || 1;
    const totalElements = clusterData?.children?.pager?.total || 0;
    const filtered = enriched.filter((school) => {
        return school.status.toLowerCase() === filter || filter === "all";
    });
    if (filtered.length < pageSize * (page - 1)) {

    }


    return (
        <Box
            padding={spacers.dp24}
            background={colors.grey100}
            height="calc(100vh - 80px)"
            overflowY="auto"
        >
            <Card padding={spacers.dp24}>
                <Box
                    display="flex"
                    justify="space-between"
                    alignItems="center"
                    marginBottom={spacers.dp24}
                >
                    <Box display="flex" gap={spacers.dp8}>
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
                <Divider margin={`${spacers.dp16} 0`} />
                <PlannerTable
                    schools={filtered}
                    onStartInspection={onStartInspection}
                    error={errorInspections}
                    fetchingInspections={fetchingInspections}
                    fetchingCluster={fetchingCluster}
                />

                <Box marginTop={spacers.dp16} display="flex" justify="center">
                    <Pagination
                        page={page}
                        pageCount={totalPages}
                        pageSize={pageSize}
                        total={totalElements}
                        onPageChange={handlePageChange}
                        pageSizes={["5", "10", "20", "50"]}
                        onPageSizeChange={handlePageSizeChange}
                    />
                </Box>
            </Card>
            <AlertStack>
                <AlertBar
                    critical
                    hidden={errorInspections ? false : true}
                    actions={[
                        {
                            label: "Reload inspections",
                            onClick: refetchInspections,
                        },
                    ]}
                >
                    {`Could not get inspection data: ${
                        errorInspections?.message || "Unknown error"
                    }`}
                </AlertBar>
            </AlertStack>
        </Box>
    );
}

function PlannerTable({
    schools,
    onStartInspection,
    error,
    fetchingInspections,
    fetchingCluster,
}) {
    return (
        <DataTable>
            <DataTableHead>
                <DataTableRow>
                    <DataTableColumnHeader>Name</DataTableColumnHeader>
                    <DataTableColumnHeader>
                        Parent District
                    </DataTableColumnHeader>
                    <DataTableColumnHeader>
                        Last Inspection
                        {fetchingInspections ? (
                            <CircularLoader small />
                        ) : error ? (
                            <IconError16 />
                        ) : (
                            ""
                        )}
                    </DataTableColumnHeader>
                    <DataTableColumnHeader>Status</DataTableColumnHeader>
                    <DataTableColumnHeader>Action</DataTableColumnHeader>
                </DataTableRow>
            </DataTableHead>

            <DataTableBody loading={fetchingCluster}>
                {schools.map((school, index) => (
                    <DataTableRow key={school.id}>
                        <DataTableCell>{school.name}</DataTableCell>
                        <DataTableCell>{school.parent}</DataTableCell>
                        <DataTableCell
                            error={school.lastInspection === "Not inspected"}
                        >
                            {school.lastInspection}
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
                            {school.status === "OK" && <Tag positive>OK</Tag>}
                        </DataTableCell>
                        <DataTableCell>
                            <Box margin={spacers.dp4}>
                                <Button
                                    onClick={() => onStartInspection(school)}
                                >
                                    Start inspection
                                </Button>
                            </Box>
                        </DataTableCell>
                    </DataTableRow>
                ))}
            </DataTableBody>
        </DataTable>
    );
}
