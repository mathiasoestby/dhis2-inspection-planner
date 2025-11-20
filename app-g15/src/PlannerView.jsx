import React, { useEffect, useState } from "react";
import { useDataQuery, useAlert } from "@dhis2/app-runtime";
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


const PAGE_SIZE = 10;
const boundary = {
  type: "Feature",
  geometry: {
    type: "Polygon",
    coordinates: [[[-16.6568,13.4351],[-16.6573,13.4288],[-16.6543,13.429],[-16.6544,13.4196],[-16.6513,13.4133],[-16.6491,13.4142],[-16.6384,13.4079],[-16.6353,13.4039],[-16.6354,13.4037],[-16.6357,13.4038],[-16.6364,13.4046],[-16.6366,13.4045],[-16.6367,13.4043],[-16.6368,13.4038],[-16.6371,13.4037],[-16.6373,13.4036],[-16.6376,13.4034],[-16.6377,13.4032],[-16.6379,13.4029],[-16.6381,13.4031],[-16.6382,13.4034],[-16.6385,13.4035],[-16.6387,13.4035],[-16.6398,13.4032],[-16.6399,13.4034],[-16.64,13.4035],[-16.6401,13.4035],[-16.6403,13.4034],[-16.6409,13.4028],[-16.6407,13.4016],[-16.6415,13.4019],[-16.6415,13.4019],[-16.6419,13.4022],[-16.6424,13.402],[-16.6426,13.4018],[-16.643,13.401],[-16.6433,13.4009],[-16.6433,13.4009],[-16.6431,13.4006],[-16.6451,13.3997],[-16.6448,13.3946],[-16.6595,13.3845],[-16.665,13.3964],[-16.6657,13.4042],[-16.6686,13.4045],[-16.6843,13.4166],[-16.6896,13.4188],[-16.692,13.4257],[-16.6976,13.4283],[-16.6986,13.4265],[-16.7048,13.4281],[-16.705,13.4359],[-16.7072,13.4413],[-16.719,13.4411],[-16.7243,13.4437],[-16.7232,13.449],[-16.7184,13.4534],[-16.7148,13.4589],[-16.7092,13.4605],[-16.7024,13.4665],[-16.6937,13.4758],[-16.6896,13.4768],[-16.6811,13.4818],[-16.678,13.4818],[-16.6715,13.4845],[-16.6675,13.4892],[-16.6647,13.4846],[-16.6616,13.476],[-16.6574,13.4738],[-16.6421,13.4742],[-16.6295,13.4703],[-16.6289,13.4679],[-16.6317,13.4566],[-16.634,13.4538],[-16.6406,13.4536],[-16.6434,13.4493],[-16.6515,13.4512],[-16.6586,13.4458],[-16.6554,13.4416],[-16.6568,13.4351]]]
  },
  properties: { name: "Kanifing" }
};

const events = [
  {
    name: "Event A",
    geometry: { type: "Point", coordinates: [-16.67, 13.44] }
  },
  {
    name: "Event B",
    geometry: { type: "Point", coordinates: [-16.68, 13.46] }
  }
];
// Split queries for better partial loading / independent refetching
const clusterQuery = {
    children: {
        resource: "organisationUnits/Bp3y61WbHwn/children", //Jj1IUjjPaWf
        params: {
            paging: false,
            order: "name:asc",
            fields: ["name", "id", "parent[id, name]"],
        },
    },
};

const inspectionsQuery = {
    events: {
        resource: "tracker/events", // Deliberate error for testing
        params: {
            orgUnitMode: "CHILDREN",
            orgUnit: "Bp3y61WbHwn",
            program: "UxK2o06ScIe",
            fields: ["event", "status", "orgUnit", "occurredAt"],
            order: "occurredAt:desc",
            paging: false,
        },
    },
};

export default function PlannerView({ onStartInspection }) {
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState(search);

    // Two separate queries so we can render organisation units even if events
    // are still loading or fail independently.
    const {
        loading: loadingCluster,
        error: errorCluster,
        data: clusterData,
        fetching: fetchingCluster,
    } = useDataQuery(clusterQuery);

    const {
        error: errorInspections,
        data: inspectionsData,
        fetching: fetchingInspections,
        refetch: refetchInspections,
    } = useDataQuery(inspectionsQuery);

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(search);
        }, 150);
        return () => clearTimeout(handler);
    }, [search]);

    if (loadingCluster)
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

    const rawSchoolData = clusterData?.children?.organisationUnits || [];
    const mappedSchoolUnits = rawSchoolData.map((child) => {
        // pick most recent event
        const lastEvent = inspectionsByOrg[child.id]?.[0];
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

    const filteredSchools = mappedSchoolUnits.filter((school) => {
        const isFilterMatch =
            school.status.toLowerCase() === filter || filter === "all";
        const isSearchMatch = debouncedSearch
            ? school.name.toLowerCase().includes(debouncedSearch.toLowerCase())
            : true;
        return isFilterMatch && isSearchMatch;
    });

    const currentPageSchools = filteredSchools.slice(
        pageSize * (page - 1),
        pageSize * page
    );
    const totalElements = filteredSchools.length;
    const totalPages = Math.ceil(totalElements / pageSize);

    return (
        <Box
            padding={spacers.dp24}
            background={colors.grey100}
            height="calc(100vh - 80px"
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
                        placeholder="Search by name of school..."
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
                    schools={currentPageSchools}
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
                        onPageChange={(page) => setPage(page)}
                        pageSizes={["5", "10", "20", "50"]}
                        onPageSizeChange={(size) => {
                            setPageSize(size);
                            setPage(1);
                        }}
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
        <DataTable scrollWidth="100%">
            <DataTableHead>
                <DataTableRow>
                    <DataTableColumnHeader fixed left="0" width="20%">
                        Name
                    </DataTableColumnHeader>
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
                {schools.map((school) => (
                    <DataTableRow key={school.id}>
                        <DataTableCell fixed left="0">
                            {school.name}
                        </DataTableCell>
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
