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
    colors,
    spacers,
} from "@dhis2/ui"

/**
 * ReportSummary.jsx
 * -------------------------------------------------------------
 * Integrert versjon med Overall Status + Recommendations.
 * Matcher DashboardModal logikk for status og forslag.
 * -------------------------------------------------------------
 */

const containerStyle = {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    backgroundColor: "#f9f9fb",
    minHeight: "calc(100vh - 64px)",
    padding: `${spacers.dp24}px`,
}

const cardStyle = {
    background: "white",
    border: `1px solid ${colors.grey400}`,
    borderRadius: 8,
    boxShadow: "0 3px 10px rgba(0,0,0,0.06)",
    padding: "30px 50px",
    maxWidth: 1000,
    width: "100%",
    margin: "30px auto",
    lineHeight: 1.5,
}

export default function ReportSummary({ summary, onDone }) {
    if (!summary) return null

    const { school, reportDate, ratios, ok, submittedAt, values: formValues = {} } = summary
    const today = new Date().toLocaleDateString()

    // Beregn samlet status på nytt (uavhengig av backend)
    const checks = {
        seatPerLearner: ratios?.seatPerLearner >= 1,
        textbookPerLearner: ratios?.textbookPerLearner >= 1,
        learnersPerTeacher: ratios?.learnersPerTeacher < 45,
        learnersPerClassroom: ratios?.learnersPerClassroom < 53,
        learnersPerToilet: ratios?.learnersPerToilet < 25,
    }
    const overallOK = Object.values(checks).every(Boolean)

    // Dynamiske anbefalinger
    const recommendations = []
    if (!checks.seatPerLearner)
        recommendations.push("Increase available seats or reduce class sizes.")
    if (!checks.textbookPerLearner)
        recommendations.push("Provide more textbooks to reach 1 per learner.")
    if (!checks.learnersPerTeacher)
        recommendations.push("Recruit or reassign teachers (<45 learners per teacher).")
    if (!checks.learnersPerClassroom)
        recommendations.push("Add or renovate classrooms (<53 learners per classroom).")
    if (!checks.learnersPerToilet)
        recommendations.push("Increase sanitation facilities (<25 learners per toilet).")
    const facilityRecommendations = [
        {
            key: "computerLab",
            message: "Provide a functional computer lab to strengthen digital learning opportunities.",
        },
        {
            key: "electricity",
            message: "Secure a stable electricity supply so ICT equipment can be used reliably.",
        },
        {
            key: "handwash",
            message: "Install or repair school handwashing facilities to promote hygiene.",
        },
        {
            key: "yard",
            message: "Develop or rehabilitate a safe yard/playground for learners.",
        },
    ]

    facilityRecommendations.forEach(({ key, message }) => {
        const hasFacility = (formValues?.[key] || "").toLowerCase() === "yes"
        if (!hasFacility) {
            recommendations.push(message)
        }
    })

    if (!recommendations.length)
        recommendations.push("All standards are met or exceeded. Keep up the good work!")

    const indicators = [
        { key: "seatPerLearner", label: "Seats per learner", unit: "≥ 1" },
        { key: "textbookPerLearner", label: "Textbooks per learner", unit: "≥ 1" },
        { key: "learnersPerTeacher", label: "Learners per teacher", unit: "< 45" },
        { key: "learnersPerClassroom", label: "Learners per classroom", unit: "< 53" },
        { key: "learnersPerToilet", label: "Learners per toilet", unit: "< 25" },
    ]

    return (
        <div style={containerStyle}>
            <div style={cardStyle}>
                <h2
                    style={{
                        marginTop: 0,
                        marginBottom: "12px",
                        fontSize: "1.6rem",
                        fontWeight: "600",
                    }}
                >
                    {school} – Inspection Summary
                </h2>
                <p style={{ color: "#555", marginBottom: "28px", fontSize: "0.95rem" }}>
                    Inspection date: {today}
                </p>

                <Divider margin="8px 0" />

                {/* Overall status */}
                <Box marginBottom="24px">
                    <strong>Overall status: </strong>
                    {overallOK ? (
                        <Tag positive>Meets standards</Tag>
                    ) : (
                        <Tag negative>Improvement needed</Tag>
                    )}
                </Box>

                <Divider margin="0px 0" />
   
                {/* --- Calculated ratios --- */}
                <h4 style={{ marginBottom: "12px" }}>Calculated ratios</h4>
                <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
                    <Card padding="20px" background="#fafafa">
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
                                    const value =
                                        ratios[ind.key] !== undefined
                                            ? ratios[ind.key].toFixed(2)
                                            : "—"
                                    const isOk = checks[ind.key]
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

                </div>
                {/* Recommendations */}
                <Box marginTop="36px">
                    <h4 style={{ marginBottom: "12px" }}>Recommendations</h4>
                    <ul style={{ paddingLeft: "20px", margin: 0 }}>
                        {recommendations.map((r, i) => (
                            <li key={i} style={{ marginBottom: "8px" }}>
                                {r}
                            </li>
                        ))}
                    </ul>
                </Box>

                <Divider margin="32px 0" />

                <Box display="flex" justify="flex-end" gap="16px">
                    <Button secondary onClick={() => window.history.back()}>
                        Back
                    </Button>
                    <Button primary onClick={onDone}>
                        Proceed to Dashboard
                    </Button>
                </Box>
            </div>
        </div>
    )
}
