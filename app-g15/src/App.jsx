import React, { useState } from "react"
import { Provider } from "@dhis2/app-runtime"
import { CssReset, TabBar, Tab, Box } from "@dhis2/ui"

import PlannerView from "./PlannerView"
import InspectionForm from "./InspectionForm"
import DashboardView from "./DashboardView"
import ReportSummary from "./ReportSummary"

const runtimeConfig = {
    baseUrl: "https://research.im.dhis2.org/in5320g15",
    apiVersion: 40,
}

function AppContent() {
    const [active, setActive] = useState("planner")
    const [selectedSchool, setSelectedSchool] = useState(null)
    const [inspections, setInspections] = useState([])
    const [summary, setSummary] = useState(null)
    const [formData, setFormData] = useState({})

    const handleStartInspection = (school) => {
        setFormData({})
        setSelectedSchool(school)
        setActive("form")
    }

    const handleSubmitInspection = (values) => {
        const toNum = (v) => (v === "" || v == null ? 0 : Number(v))

        // Henter riktig fra InspectionForm.jsx
        const learners = toNum(values.learners)
        const teachers = toNum(values.teachers)
        const classrooms = toNum(values.classrooms)
        const toilets = toNum(values.toilets) // kan legges til i skjema senere
        const textbooks = toNum(values.textbooks)
        const seats = toNum(values.seats)
        const femaleLearners = toNum(values.femaleLearners)
        const maleLearners = toNum(values.maleLearners)
        const femaleTeachers = toNum(values.femaleTeachers)
        const maleTeachers = toNum(values.maleTeachers)

        // Beregner ratioer basert på UiO-krav
        const ratios = {
            seatPerLearner: learners > 0 ? seats / learners : 0,
            textbookPerLearner: learners > 0 ? textbooks / learners : 0,
            learnersPerTeacher: teachers > 0 ? learners / teachers : 0,
            learnersPerClassroom: classrooms > 0 ? learners / classrooms : 0,
            learnersPerToilet: toilets > 0 ? learners / toilets : 0,
            gpi:
                maleLearners > 0 && maleTeachers > 0
                    ? (femaleLearners / Math.max(maleLearners, 1) +
                       femaleTeachers / Math.max(maleTeachers, 1)) / 2
                    : 0,
        }

        // Standardverdier fra oppgavetekst (Edutopia)
        const standards = {
            seatPerLearner: { cmp: ">=", target: 1 },
            textbookPerLearner: { cmp: ">=", target: 1 },
            learnersPerTeacher: { cmp: "<", target: 45 },
            learnersPerClassroom: { cmp: "<", target: 53 },
            learnersPerToilet: { cmp: "<", target: 25 },
            gpi: { cmp: "≈", target: 1, tolerance: 0.2 },
        }

        // Evaluering
        const ok = {
            seatPerLearner: ratios.seatPerLearner >= 1,
            textbookPerLearner: ratios.textbookPerLearner >= 1,
            learnersPerTeacher: ratios.learnersPerTeacher < 45,
            learnersPerClassroom: ratios.learnersPerClassroom < 53,
            learnersPerToilet: ratios.learnersPerToilet < 25,
            gpi: ratios.gpi >= 0.8 && ratios.gpi <= 1.2,
        }

        // Samlet datastruktur for oppsummering
        const data = {
            school: selectedSchool?.name || "Unknown School",
            schoolId: selectedSchool?.id || null,
            reportDate: values.reportDate || null,
            complete: values.complete || false,
            notes: values.notes || "",
            values,
            ratios,
            standards,
            ok,
            submittedAt: new Date().toISOString(),
        }

        setInspections((prev) => [...prev, data])
        setSummary(data)
        setActive("summary")
    }

    const handleSummaryDone = () => {
        setSelectedSchool(null)
        setSummary(null)
        setActive("dashboard")
    }

    return (
        <Box padding="16px">
            <TabBar>
                <Tab selected={active === "planner"} onClick={() => setActive("planner")}>
                    Planner
                </Tab>
                <Tab selected={active === "form"} disabled={!selectedSchool} onClick={() => setActive("form")}>
                    Inspection Form
                </Tab>
                <Tab selected={active === "summary"} disabled={!summary} onClick={() => setActive("summary")}>
                    Summary
                </Tab>
                <Tab selected={active === "dashboard"} onClick={() => setActive("dashboard")}>
                    Dashboard
                </Tab>
            </TabBar>

            {active === "planner" && (
                <PlannerView inspections={inspections} onStartInspection={handleStartInspection} />
            )}
            {active === "form" && selectedSchool && (
                <InspectionForm
                    school={selectedSchool}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmitInspection}
                />
            )}
            {active === "summary" && summary && (
                <ReportSummary summary={summary} onDone={handleSummaryDone} />
            )}
            {active === "dashboard" && <DashboardView inspections={inspections} />}
        </Box>
    )
}

export default function App() {
    return (
        <Provider config={runtimeConfig}>
            <CssReset />
            <AppContent />
        </Provider>
    )
}
