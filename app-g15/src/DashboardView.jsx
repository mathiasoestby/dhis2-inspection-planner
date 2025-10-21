import React, { useState } from "react"
import {
    Card,
    Box,
    DataTable,
    DataTableHead,
    DataTableRow,
    DataTableColumnHeader,
    DataTableBody,
    DataTableCell,
    Button,
    Tag,
    Modal,
    ModalTitle,
    ModalContent,
    ModalActions,
} from "@dhis2/ui"

export default function DashboardView({ inspections }) {
    const [selectedReport, setSelectedReport] = useState(null)
    const handleClose = () => setSelectedReport(null)

    const getStatus = (ok) => {
        if (!ok || typeof ok !== "object") return "Unknown"
        return Object.values(ok).every(Boolean) ? "OK" : "Needs attention"
    }

    if (!inspections?.length) {
        return (
            <Card>
                <Box padding="32px">
                    <h3>Inspection Dashboard</h3>
                    <p>No inspections yet. Conduct an inspection to view reports here.</p>
                </Box>
            </Card>
        )
    }

    return (
        <>
            <Card>
                <Box padding="32px">
                    <h3 style={{ marginBottom: "16px" }}>Inspection Dashboard</h3>

                    <DataTable>
                        <DataTableHead>
                            <DataTableRow>
                                <DataTableColumnHeader>School</DataTableColumnHeader>
                                <DataTableColumnHeader>Parent District</DataTableColumnHeader>
                                <DataTableColumnHeader>Status</DataTableColumnHeader>
                                <DataTableColumnHeader>Action</DataTableColumnHeader>
                            </DataTableRow>
                        </DataTableHead>

                        <DataTableBody>
                            {inspections.map((insp, i) => {
                                const status = getStatus(insp.ok)
                                return (
                                    <DataTableRow key={i}>
                                        <DataTableCell>{insp.school?.displayName}</DataTableCell>
                                        <DataTableCell>{insp.school?.parent?.name || "—"}</DataTableCell>
                                        <DataTableCell>
                                            {status === "OK" && <Tag positive>OK</Tag>}
                                            {status === "Needs attention" && <Tag negative>Needs attention</Tag>}
                                            {status === "Unknown" && <Tag neutral>Unknown</Tag>}
                                        </DataTableCell>
                                        <DataTableCell>
                                            <Button small onClick={() => setSelectedReport(insp)}>
                                                View Report
                                            </Button>
                                        </DataTableCell>
                                    </DataTableRow>
                                )
                            })}
                        </DataTableBody>
                    </DataTable>
                </Box>
            </Card>

            {selectedReport && (
                <InspectionModal report={selectedReport} onClose={handleClose} />
            )}
        </>
    )
}

/* ------------------------- MODAL COMPONENT ------------------------- */

function InspectionModal({ report, onClose }) {
    const { school, values, ratios, ok, submittedAt } = report || {}
    const overallOK = ok && Object.values(ok).every(Boolean)

    // Lag en kort anbefaling basert på hvilke standarder som feiler
    const recommendations = []
    if (!ok?.seatPerLearner)
        recommendations.push("Increase available seats or reduce class sizes.")
    if (!ok?.learnersPerTeacher)
        recommendations.push("Hire or reallocate teachers to improve ratio (<45:1).")
    if (!ok?.learnersPerClassroom)
        recommendations.push("Add or renovate classrooms to reduce overcrowding (<53:1).")
    if (!ok?.learnersPerToilet)
        recommendations.push("Improve sanitation by adding toilets (<25:1).")
    if (!recommendations.length)
        recommendations.push("All indicators meet or exceed Edutopia’s minimum standards.")

    // Lager et kompakt rapport-layout
    return (
        <Modal large onClose={onClose}>
            <ModalTitle>{school?.displayName} – Inspection Summary</ModalTitle>

            <ModalContent>
                <Box padding="24px" style={{ maxWidth: "800px" }}>
                    <h4 style={{ marginBottom: 4 }}>
                        Parent district: {school?.parent?.name || "—"}
                    </h4>
                    {submittedAt && (
                        <p style={{ color: "#666", marginBottom: 20 }}>
                            Inspection date: {new Date(submittedAt).toLocaleDateString()}
                        </p>
                    )}

                    <Box marginBottom="20px">
                        <strong>Overall status: </strong>
                        {overallOK ? (
                            <Tag positive>School meets standards</Tag>
                        ) : (
                            <Tag negative>Improvement needed</Tag>
                        )}
                    </Box>

                    <Box
                        display="grid"
                        style={{
                            gridTemplateColumns: "1fr 1fr",
                            gap: 24,
                            alignItems: "start",
                        }}
                    >
                        <Box>
                            <h5>Submitted values</h5>
                            {values ? (
                                Object.entries(values).map(([key, val]) => (
                                    <Box
                                        key={key}
                                        display="flex"
                                        justify="space-between"
                                        padding="4px 0"
                                    >
                                        <span>{capitalize(key)}</span>
                                        <Tag>{val}</Tag>
                                    </Box>
                                ))
                            ) : (
                                <p>No values recorded</p>
                            )}
                        </Box>

                        <Box>
                            <h5>Ratios and evaluation</h5>
                            <RatioRow
                                label="Seats per learner"
                                value={ratios?.seatPerLearner?.toFixed?.(2)}
                                good={ok?.seatPerLearner}
                                standard="≥ 1"
                            />
                            <RatioRow
                                label="Learners per teacher"
                                value={ratios?.learnersPerTeacher?.toFixed?.(1)}
                                good={ok?.learnersPerTeacher}
                                standard="< 45"
                            />
                            <RatioRow
                                label="Learners per classroom"
                                value={ratios?.learnersPerClassroom?.toFixed?.(1)}
                                good={ok?.learnersPerClassroom}
                                standard="< 53"
                            />
                            <RatioRow
                                label="Learners per toilet"
                                value={ratios?.learnersPerToilet?.toFixed?.(1)}
                                good={ok?.learnersPerToilet}
                                standard="< 25"
                            />
                        </Box>
                    </Box>

                    <Box marginTop="32px">
                        <h5>Recommendations</h5>
                        <ul>
                            {recommendations.map((r, i) => (
                                <li key={i}>{r}</li>
                            ))}
                        </ul>
                    </Box>
                </Box>
            </ModalContent>

            <ModalActions>
                <Button secondary onClick={onClose}>
                    Close
                </Button>
            </ModalActions>
        </Modal>
    )
}

/* ------------------------- HELPER COMPONENTS ------------------------- */

function RatioRow({ label, value, good, standard }) {
    return (
        <Box display="flex" justify="space-between" align="center" padding="3px 0">
            <span>
                {label}{" "}
                <small style={{ color: "#777" }}>({standard})</small>
            </span>
            <Tag positive={good} negative={!good && value != null}>
                {value ?? "—"}
            </Tag>
        </Box>
    )
}

function capitalize(str = "") {
    return str.charAt(0).toUpperCase() + str.slice(1)
}
