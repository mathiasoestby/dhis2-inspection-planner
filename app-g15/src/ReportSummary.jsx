// ReportSummary.jsx
import React from "react"
import {
    Box,
    Card,
    Button,
    Divider,
    Tag,
    NoticeBox,
    DataTable,
    DataTableHead,
    DataTableRow,
    DataTableColumnHeader,
    DataTableBody,
    DataTableCell,
} from "@dhis2/ui"

/**
 * ReportSummary.jsx
 * -------------------------------------------------------------
 * Oppsummeringsside etter fullført inspeksjonsskjema.
 * Viser nøkkelindikatorer (ratios) og vurdering mot standard.
 * -------------------------------------------------------------
 */

export default function ReportSummary({ summary, onDone }) {
    if (!summary) return null

    const { school, reportDate, ratios, standards, ok, submittedAt } = summary

    const indicators = [
        { key: "seatPerLearner", label: "Seats per learner", unit: "≥ 1" },
        { key: "textbookPerLearner", label: "Textbooks per learner", unit: "≥ 1" },
        { key: "learnersPerTeacher", label: "Learners per teacher", unit: "< 45" },
        { key: "learnersPerClassroom", label: "Learners per classroom", unit: "< 53" },
        { key: "learnersPerToilet", label: "Learners per toilet", unit: "< 25" },
    ]

    return (
        <Box
            maxWidth="900px"
            margin="auto"
            background="#fff"
            borderRadius="6px"
            border="1px solid #e3e6eb"
            padding="32px"
            boxShadow="0 1px 3px rgba(0,0,0,0.05)"
        >
            <h2 style={{ marginBottom: "4px" }}>Inspection Summary</h2>
            <p style={{ color: "#666", marginBottom: "12px" }}>
                Below is an overview of calculated ratios and their compliance
                with the Edutopia school inspection standards.
            </p>

            <Divider margin="12px 0" />

            <Box marginBottom="12px">
                <Tag positive>{school}</Tag>{" "}
                <Tag neutral>{new Date(reportDate).toLocaleDateString()}</Tag>{" "}
                <Tag neutral>Submitted {new Date(submittedAt).toLocaleString()}</Tag>
            </Box>

            <NoticeBox success title="Inspection completed successfully">
                Your inspection data was recorded. Review the key performance
                indicators below before proceeding to the dashboard.
            </NoticeBox>

            <Divider margin="16px 0" />

            <Card padding="16px" background="#fafafa">
                <h4 style={{ marginBottom: "8px" }}>Key Ratios</h4>

                <DataTable>
                    <DataTableHead>
                        <DataTableRow>
                            <DataTableColumnHeader>Indicator</DataTableColumnHeader>
                            <DataTableColumnHeader>Value</DataTableColumnHeader>
                            <DataTableColumnHeader>Standard</DataTableColumnHeader>
                            <DataTableColumnHeader>Status</DataTableColumnHeader>
                        </DataTableRow>
                    </DataTableHead>
                    <DataTableBody>
                        {indicators.map((ind) => {
                            const value = ratios[ind.key]?.toFixed(2)
                            const isOk = ok[ind.key]
                            return (
                                <DataTableRow key={ind.key}>
                                    <DataTableCell>{ind.label}</DataTableCell>
                                    <DataTableCell>{value}</DataTableCell>
                                    <DataTableCell>{ind.unit}</DataTableCell>
                                    <DataTableCell>
                                        {isOk ? (
                                            <Tag positive>Meets standard</Tag>
                                        ) : (
                                            <Tag negative>Below standard</Tag>
                                        )}
                                    </DataTableCell>
                                </DataTableRow>
                            )
                        })}
                    </DataTableBody>
                </DataTable>
            </Card>

            <Divider margin="20px 0" />


            <Box display="flex" justify="flex-end" gap="12px">
                <Button secondary onClick={() => window.history.back()}>
                    Back
                </Button>
                <Button primary onClick={onDone}>
                    Proceed to Dashboard
                </Button>
            </Box>
        </Box>
    )
}
