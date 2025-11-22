import { useEffect, useState } from "react";
import styles from "./PlannerView.module.css";
import { useDataQuery } from "@dhis2/app-runtime";
import {
    Box,
    Button,
    Card,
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
    SingleSelect,
    SingleSelectOption,
    spacers,
    IconSearch16,
} from "@dhis2/ui";

const PAGE_SIZE = 20;

// Queries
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
        resource: "tracker/events",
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
    // State
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState(search);

    // Queries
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
    } = useDataQuery(inspectionsQuery);

    // Debounce search
    useEffect(() => {
        const handler = setTimeout(() => setDebouncedSearch(search), 150);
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

    // Build inspection lookup
    const inspections = inspectionsData?.events?.events || [];
    const inspectionsByOrg = inspections.reduce((acc, ev) => {
        if (!ev.orgUnit) return acc;
        if (!acc[ev.orgUnit]) acc[ev.orgUnit] = [];
        acc[ev.orgUnit].push(ev);
        return acc;
    }, {});

    // Status logic
    const computeStatus = (lastInspection) => {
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

    // Map cluster -> rows
    const rawSchoolData = clusterData?.children?.organisationUnits || [];
    const mappedSchoolUnits = rawSchoolData.map((child) => {
        const lastEvent = inspectionsByOrg[child.id]?.[0];
        return {
            id: child.id,
            name: child.name,
            parent: child.parent?.name || "N/A",
            lastInspection:
                lastEvent?.occurredAt.split("T")[0] || "Not inspected",
            status: computeStatus(lastEvent),
        };
    });

    // Apply filters
    let filteredSchools = mappedSchoolUnits;

    if (debouncedSearch) {
        filteredSchools = filteredSchools.filter((school) =>
            school.name.toLowerCase().includes(debouncedSearch.toLowerCase())
        );
    }

    return (
        <div className={styles.container}>
            <h1 style={{ marginLeft: spacers.dp16 }}>Planner</h1> 

            <Box height="100%">
                <Card>
                    <div className={styles.inner}>
                        {/* Filter chips + Search */}

                        <Box>
                            <InputField
                                label="Search schools"
                                placeholder="Type to filter by name..."
                                value={search}
                                dense
                                prefixIcon={<IconSearch16 />}
                                onChange={({ value }) => {
                                    setSearch(value);
                                }}
                            />
                        </Box>
                        <Divider
                            marginTop={spacers.dp16}
                            marginBottom={spacers.dp16}
                        />
                        <PlannerTable
                            schools={filteredSchools}
                            fetchingCluster={fetchingCluster}
                            fetchingInspections={fetchingInspections}
                            error={errorInspections}
                            onStartInspection={onStartInspection}
                        />
                    </div>
                </Card>
            </Box>
        </div>
    );
}

function PlannerTable({
    schools,
    onStartInspection,
    error,
    fetchingInspections,
    fetchingCluster,
}) {
    const [districtFilter, setDistrictFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [inspectionSort, setInspectionSort] = useState("none");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);

    const allDistricts = Array.from(new Set(schools.map((s) => s.parent)));

    // Apply table-local filters and sort
    let tableSchools = schools;
    if (districtFilter !== "all") {
        tableSchools = tableSchools.filter((s) => s.parent === districtFilter);
    }
    if (statusFilter !== "all") {
        tableSchools = tableSchools.filter((s) => s.status === statusFilter);
    }
    if (inspectionSort !== "none") {
        tableSchools = [...tableSchools].sort((a, b) => {
            if (a.lastInspection === "Not inspected") return 1;
            if (b.lastInspection === "Not inspected") return -1;
            const diff =
                new Date(a.lastInspection) - new Date(b.lastInspection);
            return inspectionSort === "asc" ? diff : -diff;
        });
    }

    const totalElements = tableSchools.length;
    const totalPages = Math.ceil(totalElements / pageSize) || 1;
    const currentPageSchools = tableSchools.slice(
        pageSize * (page - 1),
        pageSize * page
    );

    return (
        <>
            <DataTable scrollWidth="100%">
                {/* Table header */}
                <DataTableHead>
                    <DataTableRow>
                        <DataTableColumnHeader 
                            fixed 
                            left="0" 
                            width="22%"
                        >
                            Name
                        </DataTableColumnHeader>
                        <DataTableColumnHeader
                            name="parent"
                            showFilter={districtFilter !== "all"}
                            onFilterIconClick={() => {
                                if (districtFilter === "all")
                                    setDistrictFilter(allDistricts[0] || "all");
                                else setDistrictFilter("all");
                            }}
                            filter={
                                <SingleSelect
                                    dense
                                    selected={allDistricts.includes(districtFilter) ? districtFilter : "all"}
                                    onChange={({ selected }) => {
                                        setDistrictFilter(selected);
                                        setPage(1);
                                    }}
                                    placeholder="Filter"
                                >
                                    <SingleSelectOption
                                        label="All"
                                        value="all"
                                    />
                                    {allDistricts.map((d) => (
                                        <SingleSelectOption
                                            key={d}
                                            label={d}
                                            value={d}
                                        />
                                    ))}
                                </SingleSelect>
                            }
                        >
                            Parent District
                        </DataTableColumnHeader>
                        <DataTableColumnHeader
                            name="lastInspection"
                            onSortIconClick={() => {
                                if (inspectionSort === "none")
                                    setInspectionSort("asc");
                                else if (inspectionSort === "asc")
                                    setInspectionSort("desc");
                                else setInspectionSort("none");
                            }}
                            sortDirection={
                                inspectionSort === "none"
                                    ? "default"
                                    : inspectionSort
                            }
                            sortIconTitle="Sort by last inspection date"
                        >
                            Last Inspection
                        </DataTableColumnHeader>
                        <DataTableColumnHeader
                            name="status"
                            showFilter={statusFilter !== "all"}
                            onFilterIconClick={() => {
                                if (statusFilter === "all")
                                    setStatusFilter("Critical");
                                else setStatusFilter("all");
                                setPage(1);
                            }}
                            filter={
                                <SingleSelect
                                    dense
                                    selected={statusFilter}
                                    onChange={({ selected }) => {
                                        setStatusFilter(selected);
                                        setPage(1);
                                    }}
                                    placeholder="Filter"
                                >
                                    {[
                                        "all",
                                        "Critical",
                                        "Overdue",
                                        "Incomplete",
                                        "OK",
                                    ].map((status) => (
                                        <SingleSelectOption
                                            key={status}
                                            label={
                                                status.charAt(0).toUpperCase() +
                                                status.slice(1)
                                            }
                                            value={status}
                                        />
                                    ))}
                                </SingleSelect>
                            }
                        >
                            Status
                        </DataTableColumnHeader>
                        <DataTableColumnHeader>Action</DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>

                {/* Table body */}
                <DataTableBody loading={fetchingCluster}>
                    {currentPageSchools.map((school) => (
                        <DataTableRow key={school.id}>
                            <DataTableCell
                                fixed
                                left="0"
                                width="22%"
                                className={styles.stickyNameCell}
                            >
                                {school.name}
                            </DataTableCell>
                            <DataTableCell>
                                {school.parent}
                            </DataTableCell>
                            <DataTableCell>
                                {school.lastInspection === "Not inspected" ? (
                                    <Tag neutral>Not inspected</Tag>
                                ) : (
                                    school.lastInspection
                                )}
                            </DataTableCell>
                            <DataTableCell>
                                {school.status === "Critical" && (
                                    <Tag negative>Critical</Tag>
                                )}
                                {school.status === "Overdue" && (
                                    <Tag>Overdue</Tag>
                                )}
                                {school.status === "Incomplete" && (
                                    <Tag neutral>Incomplete</Tag>
                                )}
                                {school.status === "OK" && (
                                    <Tag positive>OK</Tag>
                                )}
                            </DataTableCell>
                            <DataTableCell>
                                <Button
                                    small
                                    primary
                                    onClick={() => onStartInspection(school)}
                                >
                                    Start Inspection
                                </Button>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>
            {/* Pagination */}
            <Box className={styles.paginationContainer}>
                <Pagination
                    page={page}
                    pageCount={totalPages}
                    pageSize={pageSize}
                    total={totalElements}
                    pageSizes={["5", "10", "20", "50"]}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />
            </Box>
        </>
    );
}
