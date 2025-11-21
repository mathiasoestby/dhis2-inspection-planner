// PlannerView.jsx – Final Clean Version (No syntax errors)
// DHIS2 SingleSelect filters + sticky pagination + improved UX

import React, { useEffect, useState } from "react";
import { useDataQuery } from "@dhis2/app-runtime";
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
    SingleSelect,
    SingleSelectOption,
    colors,
    spacers,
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
    const [filter, setFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_SIZE);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState(search);

    // Column filters
    const [districtFilter, setDistrictFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [inspectionSort, setInspectionSort] = useState("none");

    // Queries
    const {
        loading: loadingCluster,
        error: errorCluster,
        data: clusterData,
        fetching: fetchingCluster
    } = useDataQuery(clusterQuery);

    const {
        error: errorInspections,
        data: inspectionsData,
        fetching: fetchingInspections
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
        if (lastInspection.status?.toLowerCase() === "active") return "Incomplete";

        if (lastInspection.occurredAt) {
            const days = Math.floor(
                (Date.now() - new Date(lastInspection.occurredAt)) /
                    (1000 * 60 * 60 * 24)
            );
            if (days > 365) return "Overdue";
        }
        return "OK";
    };

    // Map cluster → rows
    const rawSchoolData = clusterData?.children?.organisationUnits || [];
    const mappedSchoolUnits = rawSchoolData.map((child) => {
        const lastEvent = inspectionsByOrg[child.id]?.[0];
        return {
            id: child.id,
            name: child.name,
            parent: child.parent?.name || "N/A",
            lastInspection: lastEvent?.occurredAt
                ? new Date(lastEvent.occurredAt).toLocaleDateString()
                : "Not inspected",
            status: computeStatus(lastEvent),
        };
    });

    // Apply filters
    let filteredSchools = mappedSchoolUnits;

    if (filter !== "all") {
        filteredSchools = filteredSchools.filter((s) =>
            s.status.toLowerCase() === filter
        );
    }

    if (debouncedSearch) {
        filteredSchools = filteredSchools.filter((s) =>
            s.name.toLowerCase().includes(debouncedSearch.toLowerCase())
        );
    }

    if (districtFilter !== "all") {
        filteredSchools = filteredSchools.filter((s) => s.parent === districtFilter);
    }

    if (statusFilter !== "all") {
        filteredSchools = filteredSchools.filter((s) => s.status === statusFilter);
    }

    if (inspectionSort === "asc") {
        filteredSchools = [...filteredSchools].sort(
            (a, b) => new Date(a.lastInspection) - new Date(b.lastInspection)
        );
    }
    if (inspectionSort === "desc") {
        filteredSchools = [...filteredSchools].sort(
            (a, b) => new Date(b.lastInspection) - new Date(a.lastInspection)
        );
    }

    const currentPageSchools = filteredSchools.slice(
        pageSize * (page - 1),
        pageSize * page
    );

    const totalElements = filteredSchools.length;
    const totalPages = Math.ceil(totalElements / pageSize);

    return (
        <Box padding={spacers.dp24} background={colors.grey100} height="100%" overflowY="auto">
            <Card padding={spacers.dp24}>
                {/* Filter chips + Search */}
                <Box display="flex" justify="space-between" alignItems="center" marginBottom={spacers.dp16}>
                            <Divider margin="10px 0" />
                    <InputField
                        label="Search schools"
                        placeholder="Type to filter by name..."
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

                {/* Table */}
                <PlannerTable
                    schools={currentPageSchools}
                    fetchingCluster={fetchingCluster}
                    fetchingInspections={fetchingInspections}
                    error={errorInspections}
                    onStartInspection={onStartInspection}
                    districtFilter={districtFilter}
                    setDistrictFilter={setDistrictFilter}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    inspectionSort={inspectionSort}
                    setInspectionSort={setInspectionSort}
                    allDistricts={Array.from(new Set(mappedSchoolUnits.map((s) => s.parent)))}
                />

                {/* Sticky pagination */}
                <Box
                    marginTop={spacers.dp24}
                    display="flex"
                    justify="center"
                    position="fixed"
                    bottom={0}
                    width="100%"
                    background={colors.white}
                    padding={spacers.dp8}
                >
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
            </Card>
        </Box>
    );
}

function PlannerTable({
    schools,
    onStartInspection,
    error,
    fetchingInspections,
    fetchingCluster,
    districtFilter,
    setDistrictFilter,
    statusFilter,
    setStatusFilter,
    inspectionSort,
    setInspectionSort,
    allDistricts
}) {
    return (
        <DataTable scrollWidth="100%">
            <DataTableHead>
                <DataTableRow>
                    {/* NAME */}
                    <DataTableColumnHeader fixed left="0" width="22%">
                        Name
                    </DataTableColumnHeader>

                    {/* DISTRICT FILTER */}
                    <DataTableColumnHeader>
                        Parent District
                        <SingleSelect
                            dense
                            selected={districtFilter}
                            onChange={({ selected }) => setDistrictFilter(selected)}
                            placeholder="Filter"
                        >
                            <SingleSelectOption label="All" value="all" />
                            {allDistricts.map((d) => (
                                <SingleSelectOption key={d} label={d} value={d} />
                            ))}
                        </SingleSelect>
                    </DataTableColumnHeader>

                    {/* LAST INSPECTION SORT */}
                    <DataTableColumnHeader>
                        Last Inspection
                        <SingleSelect
                            dense
                            selected={inspectionSort}
                            onChange={({ selected }) => setInspectionSort(selected)}
                            placeholder="Sort"
                        >
                            <SingleSelectOption label="No sorting" value="none" />
                            <SingleSelectOption label="Oldest first" value="asc" />
                            <SingleSelectOption label="Newest first" value="desc" />
                        </SingleSelect>

                        {fetchingInspections && <CircularLoader small />}
                        {error && <Tag negative>!</Tag>}
                    </DataTableColumnHeader>

                    {/* STATUS FILTER */}
                    <DataTableColumnHeader>
                        Status
                        <SingleSelect
                            dense
                            selected={statusFilter}
                            onChange={({ selected }) => setStatusFilter(selected)}
                            placeholder="Filter"
                        >
                            <SingleSelectOption label="All" value="all" />
                            <SingleSelectOption label="Critical" value="Critical" />
                            <SingleSelectOption label="Overdue" value="Overdue" />
                            <SingleSelectOption label="Incomplete" value="Incomplete" />
                            <SingleSelectOption label="OK" value="OK" />
                        </SingleSelect>
                    </DataTableColumnHeader>

                    {/* ACTION */}
                    <DataTableColumnHeader>Action</DataTableColumnHeader>
                </DataTableRow>
            </DataTableHead>

            {/* TABLE BODY */}
            <DataTableBody loading={fetchingCluster}>
                {schools.map((school) => (
                    <DataTableRow key={school.id}>
                        <DataTableCell fixed left="0" background={colors.white}>
                            {school.name}
                        </DataTableCell>
                        <DataTableCell>{school.parent}</DataTableCell>
                        <DataTableCell>
                            {school.lastInspection === "Not inspected" ? (
                                <Tag neutral>Not inspected</Tag>
                            ) : (
                                school.lastInspection
                            )}
                        </DataTableCell>
                        <DataTableCell>
                            {school.status === "Critical" && <Tag negative>Critical</Tag>}
                            {school.status === "Overdue" && <Tag warning>Overdue</Tag>}
                            {school.status === "Incomplete" && <Tag neutral>Incomplete</Tag>}
                            {school.status === "OK" && <Tag positive>OK</Tag>}
                        </DataTableCell>
                        <DataTableCell>
                            <Button small primary onClick={() => onStartInspection(school)}>
                                Start Inspection
                            </Button>
                        </DataTableCell>
                    </DataTableRow>
                ))}
            </DataTableBody>
        </DataTable>
    );
}
