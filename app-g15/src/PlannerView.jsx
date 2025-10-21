import React, { useState } from "react"
import { useDataQuery } from "@dhis2/app-runtime"
import {
    Box,
    Chip,
    InputField,
    DataTable,
    DataTableHead,
    DataTableRow,
    DataTableColumnHeader,
    DataTableBody,
    DataTableCell,
    Tag,
    Button,
    Pagination,
    CircularLoader,
    NoticeBox,
} from "@dhis2/ui"

/**
 * Hovedspørring:
 * Henter alle organisasjonsenheter (skoler) fra DHIS2 med tilhørende felter.
 * Bruker feltene fra API-dokumentasjonen:
 * https://docs.dhis2.org/en/develop/using-the-api/dhis-core-version-master/metadata.html#webapi_metadata_object_filter
 */
const query = {
    schools: {
        resource: "organisationUnits",
        params: ({ page }) => ({
            paging: true,
            pageSize: 20,
            page: page || 1,
            fields: "id,displayName,level,parent[name],children[id,name],geometry,dataSets[id,name],programs[id,name]",
        }),
    },
}

export default function PlannerView({ onStartInspection }) {
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState("all")

    // useDataQuery henter data via DHIS2 runtimeConfig (fra App.jsx)
    const { loading, error, data, refetch } = useDataQuery(query, { variables: { page } })

    if (loading)
        return (
            <Box align="center" justify="center" minHeight="60vh">
                <CircularLoader />
            </Box>
        )

    if (error)
        return (
            <NoticeBox title="Error loading schools">{error.message}</NoticeBox>
        )

    // data.schools.organisationUnits → liste av enheter (skoler)
    const schools = data?.schools?.organisationUnits ?? []
    const pager = data?.schools?.pager ?? { page: 1, pageCount: 1 }

    // Simuler statusverdier lokalt
    const withStatus = schools.map((s, i) => ({
        ...s,
        status: i % 3 === 0 ? "Critical" : i % 3 === 1 ? "Overdue" : "OK",
        lastInspection:
            i % 3 === 0
                ? "2023-03-10"
                : i % 3 === 1
                ? "2024-10-12"
                : "2025-01-20",
    }))

    // Lokal filtrering (kun på siden som vises)
    const filtered = withStatus.filter((s) => {
        const matchesSearch = s.displayName.toLowerCase().includes(search.toLowerCase())
        const matchesFilter = filter === "all" ? true : s.status.toLowerCase() === filter
        return matchesSearch && matchesFilter
    })

    return (
        <Box padding="24px">
            {/* --- Filter og søk --- */}
            <Box display="flex" justify="space-between" marginBottom="16px" gap="16px">
                <Box display="flex" gap="8px">
                    {["all", "critical", "overdue", "ok"].map((f) => (
                        <Chip key={f} dense selected={filter === f} onClick={() => setFilter(f)}>
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                        </Chip>
                    ))}
                </Box>
                <InputField
                    dense
                    label="Search schools"
                    value={search}
                    onChange={({ value }) => setSearch(value)}
                    placeholder="Type school name..."
                    width="280px"
                />
            </Box>

            {/* --- Tabellvisning av skoler --- */}
            <DataTable>
                <DataTableHead>
                    <DataTableRow>
                        <DataTableColumnHeader>Name</DataTableColumnHeader>
                        <DataTableColumnHeader>Parent District</DataTableColumnHeader>
                        <DataTableColumnHeader>Programs</DataTableColumnHeader>
                        <DataTableColumnHeader>Datasets</DataTableColumnHeader>
                        <DataTableColumnHeader>Last Inspection</DataTableColumnHeader>
                        <DataTableColumnHeader>Status</DataTableColumnHeader>
                        <DataTableColumnHeader>Action</DataTableColumnHeader>
                    </DataTableRow>
                </DataTableHead>

                <DataTableBody>
                    {filtered.map((school) => (
                        <DataTableRow key={school.id}>
                            <DataTableCell>{school.displayName}</DataTableCell>
                            <DataTableCell>{school.parent?.name || "-"}</DataTableCell>
                            <DataTableCell>
                                {school.programs?.map((p) => p.name).join(", ") || "—"}
                            </DataTableCell>
                            <DataTableCell>
                                {school.dataSets?.map((d) => d.name).join(", ") || "—"}
                            </DataTableCell>
                            <DataTableCell>{school.lastInspection}</DataTableCell>
                            <DataTableCell>
                                {school.status === "Critical" && <Tag negative>Critical</Tag>}
                                {school.status === "Overdue" && <Tag warning>Overdue</Tag>}
                                {school.status === "OK" && <Tag positive>OK</Tag>}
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

            {/* --- Paginering --- */}
            <Box marginTop="16px" justify="center">
                <Pagination
                    page={pager.page}
                    pageCount={pager.pageCount}
                    onPageChange={({ page }) => {
                        setPage(page)
                        refetch({ page })
                    }}
                    hidePageSizeSelect
                />
            </Box>
        </Box>
    )
}
