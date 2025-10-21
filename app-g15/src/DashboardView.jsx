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

    const getStatus = (ratios) => {
        if (!ratios) return "Unknown"
        const ok =
            ratios.seatPerLearner >= 1 &&
            ratios.textbookPerLearner >= 1 &&
            ratios.learnersPerTeacher < 45 &&
            ratios.learnersPerClassroom < 53 &&
            ratios.learnersPerToilet < 25
        return ok ? "OK" : "Needs attention"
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
                                <DataTableColumnHeader>Report date</DataTableColumnHeader>
                                <DataTableColumnHeader>Status</DataTableColumnHeader>
                                <DataTableColumnHeader>Action</DataTableColumnHeader>
                            </DataTableRow>
                        </DataTableHead>

                        <DataTableBody>
                            {inspections.map((insp, i) => {
                                const status = getStatus(insp.ratios)
                                return (
                                    <DataTableRow key={i}>
                                        <DataTableCell>{insp.school}</DataTableCell>
                                        <DataTableCell>
                                            {insp.reportDate || "—"}
                                        </DataTableCell>
                                        <DataTableCell>
                                            {status === "OK" && <Tag positive>OK</Tag>}
                                            {status === "Needs attention" && (
                                                <Tag negative>Needs attention</Tag>
                                            )}
                                            {status === "Unknown" && (
                                                <Tag neutral>Unknown</Tag>
                                            )}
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
    const { school, reportDate, data, ratios } = report || {}

    // Beregn oppfyllelse
    const ok = {
        seatPerLearner: ratios?.seatPerLearner >= 1,
        textbookPerLearner: ratios?.textbookPerLearner >= 1,
        learnersPerTeacher: ratios?.learnersPerTeacher < 45,
        learnersPerClassroom: ratios?.learnersPerClassroom < 53,
        learnersPerToilet: ratios?.learnersPerToilet < 25
    }

    const overallOK = Object.values(ok).every(Boolean)

    // Dynamiske anbefalinger
    const recommendations = []
    if (!ok.seatPerLearner)
        recommendations.push("Increase available seats or reduce class sizes.")
    if (!ok.textbookPerLearner)
        recommendations.push("Provide more textbooks to reach 1 per learner.")
    if (!ok.learnersPerTeacher)
        recommendations.push("Recruit or reassign teachers (<45 learners per teacher).")
    if (!ok.learnersPerClassroom)
        recommendations.push("Add or renovate classrooms (<53 learners per classroom).")
    if (!ok.learnersPerToilet)
        recommendations.push("Increase sanitation facilities (<25 learners per toilet).")
    if (!recommendations.length)
        recommendations.push("All standards are met or exceeded. Keep up the good work!")

    return (
        <Modal large onClose={onClose}>
            <ModalTitle>{school} – Inspection Summary</ModalTitle>

            <ModalContent>
                <Box padding="24px" style={{ maxWidth: "800px" }}>
                    <p style={{ color: "#666" }}>
                        Inspection date: {reportDate || "—"}
                    </p>

                    <Box marginBottom="16px">
                        <strong>Overall status: </strong>
                        {overallOK ? (
                            <Tag positive>Meets standards</Tag>
                        ) : (
                            <Tag negative>Improvement needed</Tag>
                        )}
                    </Box>

                    <Box
                        display="grid"
                        style={{
                            gridTemplateColumns: "1fr 1fr",
                            gap: 24,
                        }}
                    >
                        <Box>
                            <h5>Entered values</h5>
                            {data ? (
                                <>
                                    <ValueRow label="Learners" value={data.learners} />
                                    <ValueRow label="Teachers" value={data.teachers} />
                                    <ValueRow label="Textbooks" value={data.textbooks} />
                                    <ValueRow label="Seats" value={data.seats} />
                                    <ValueRow label="Classrooms" value={data.classrooms} />
                                    <ValueRow label="Toilets" value={data.toilets} />
                                    <ValueRow
                                        label="Female learners"
                                        value={data.femaleLearners}
                                    />
                                    <ValueRow
                                        label="Male learners"
                                        value={data.maleLearners}
                                    />
                                </>
                            ) : (
                                <p>No data recorded</p>
                            )}
                        </Box>

                        <Box>
                            <h5>Calculated ratios</h5>
                            <RatioRow
                                label="Seats per learner"
                                value={ratios?.seatPerLearner?.toFixed?.(2)}
                                good={ok.seatPerLearner}
                                standard="≥ 1"
                            />
                            <RatioRow
                                label="Textbooks per learner"
                                value={ratios?.textbookPerLearner?.toFixed?.(2)}
                                good={ok.textbookPerLearner}
                                standard="≥ 1"
                            />
                            <RatioRow
                                label="Learners per teacher"
                                value={ratios?.learnersPerTeacher?.toFixed?.(1)}
                                good={ok.learnersPerTeacher}
                                standard="< 45"
                            />
                            <RatioRow
                                label="Learners per classroom"
                                value={ratios?.learnersPerClassroom?.toFixed?.(1)}
                                good={ok.learnersPerClassroom}
                                standard="< 53"
                            />
                            <RatioRow
                                label="Learners per toilet"
                                value={ratios?.learnersPerToilet?.toFixed?.(1)}
                                good={ok.learnersPerToilet}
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

function ValueRow({ label, value }) {
    return (
        <Box display="flex" justify="space-between" padding="2px 0">
            <span>{label}</span>
            <Tag>{value ?? "—"}</Tag>
        </Box>
    )
}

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
