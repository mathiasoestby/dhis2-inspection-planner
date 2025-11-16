import React, { useState } from "react"
import { useDataQuery } from "@dhis2/app-runtime"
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
} from "@dhis2/ui"

const query = {
    clusters: {
        resource: "organisationUnits",
        params: {
            filter: "level:eq:3",
            fields:
                "id,displayName,children[id,displayName,parent[id,displayName]]",
            paging: false,
        },
    },
}

export default function PlannerView({ inspections = [], onStartInspection }) {
    const { loading, error, data } = useDataQuery(query)
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState("all")
    const [page, setPage] = useState(1)
    const pageSize = 20

    if (loading)
        return (
            <Box align="center" justify="center" height="80vh">
                <CircularLoader large />
            </Box>
        )

    if (error)
        return (
            <NoticeBox title="Error loading school data">
                Could not load school data: {error.message}
            </NoticeBox>
        )

    // Flatten cluster → school
    const clusters = data?.clusters?.organisationUnits || []
    const allSchools = clusters.flatMap((cluster) =>
        (cluster.children || []).map((school) => ({
            id: school.id,
            name: school.displayName,
            parent: cluster.displayName,
        }))
    )

    // 🔹 erstattet "New"-status-logikken med pl.jsx-stilen (demo-data)
    const enriched = allSchools.map((s, i) => ({
        ...s,
        lastInspection:
            i % 3 === 0
                ? "2023-03-10"
                : i % 3 === 1
                ? "2024-10-12"
                : "2025-01-20",
        status: i % 3 === 0 ? "Critical" : i % 3 === 1 ? "Overdue" : "OK",
    }))

    // Filtrering
    const filtered = enriched.filter((s) => {
        const matchSearch = s.name.toLowerCase().includes(search.toLowerCase())
        const matchFilter =
            filter === "all" ? true : s.status.toLowerCase() === filter
        return matchSearch && matchFilter
    })

    // Paging
    const totalPages = Math.ceil(filtered.length / pageSize)
    const paginated = filtered.slice((page - 1) * pageSize, page * pageSize)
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
                        {["all", "critical", "overdue", "ok"].map((f) => (
                            <Chip
                                key={f}
                                dense
                                selected={filter === f}
                                onClick={() => {
                                    setFilter(f)
                                    setPage(1)
                                }}
                            >
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </Chip>
                        ))}
                    </Box>

                    <InputField
                        label="Search"
                        placeholder="Search school..."
                        value={search}
                        onChange={({ value }) => {
                            setSearch(value)
                            setPage(1)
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
                            <DataTableColumnHeader>Status</DataTableColumnHeader>
                            <DataTableColumnHeader>Action</DataTableColumnHeader>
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
                                    {school.lastInspection}
                                </DataTableCell>
                                <DataTableCell>
                                    {school.status === "Critical" && (
                                        <Tag negative>Critical</Tag>
                                    )}
                                    {school.status === "Overdue" && (
                                        <Tag neutral>Overdue</Tag>
                                    )}
                                    {school.status === "OK" && (
                                        <Tag positive>OK</Tag>
                                    )}
                                </DataTableCell>
                                <DataTableCell>
                                    <Button
                                        small
                                        primary
                                        onClick={() => {console.log("ajsdjsd", school);onStartInspection(school)}}
                                    >
                                        Start inspection
                                    </Button>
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
        </Box>
    )
}