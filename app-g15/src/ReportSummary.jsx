import React from "react"
import { Card, Button, Tag, Box } from "@dhis2/ui"

export default function ReportSummary({ summary, onDone }) {
    if (!summary) return null
    const { school, values, ratios, ok } = summary

    const Item = ({ label, value, good }) => (
        <Box display="flex" justify="space-between" align="center" padding="6px 0">
            <div>{label}</div>
            <Tag positive={good} negative={!good}>
                {String(value) ?? "—"}
            </Tag>
        </Box>
    )

    const toFixedOrDash = (val, digits = 2) =>
        typeof val === "number" && !isNaN(val) ? val.toFixed(digits) : "—"

    return (
        <Card>
            <Box padding="32px" maxWidth="700px" margin="0 auto">
                <h3 style={{ marginBottom: "16px" }}>{school?.displayName}</h3>

                <Box display="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                    <Box>
                        <h4 style={{ marginBottom: "8px" }}>Submitted values</h4>
                        {Object.entries(values).map(([k, v]) => (
                            <Item key={k} label={capitalize(k)} value={v} good />
                        ))}
                    </Box>

                    <Box>
                        <h4 style={{ marginBottom: "8px" }}>Ratios</h4>
                        <Item
                            label="Seats per learner"
                            value={toFixedOrDash(ratios?.seatPerLearner)}
                            good={ok?.seatPerLearner}
                        />
                        <Item
                            label="Textbooks per learner"
                            value={toFixedOrDash(ratios?.textbookPerLearner)}
                            good={ok?.textbookPerLearner}
                        />
                        <Item
                            label="Learners per teacher"
                            value={toFixedOrDash(ratios?.learnersPerTeacher, 1)}
                            good={ok?.learnersPerTeacher}
                        />
                        <Item
                            label="Learners per classroom"
                            value={toFixedOrDash(ratios?.learnersPerClassroom, 1)}
                            good={ok?.learnersPerClassroom}
                        />
                        <Item
                            label="Learners per toilet"
                            value={toFixedOrDash(ratios?.learnersPerToilet, 1)}
                            good={ok?.learnersPerToilet}
                        />
                        <Item
                            label="Gender Parity Index (GPI)"
                            value={toFixedOrDash(ratios?.gpi, 2)}
                            good={ok?.gpi}
                        />
                    </Box>
                </Box>

                <Box marginTop="24px" display="flex" justify="flex-end">
                    <Button primary onClick={onDone}>
                        Continue
                    </Button>
                </Box>
            </Box>
        </Card>
    )
}

function capitalize(str = "") {
    return str.charAt(0).toUpperCase() + str.slice(1)
}
