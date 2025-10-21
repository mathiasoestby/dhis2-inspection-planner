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

    // Legg til initial formData for å unngå undefined-feil
    const [formData, setFormData] = useState({
        learners: "",
        teachers: "",
        classrooms: "",
        toilets: "",
        textbooks: "",
        seats: "",
        femaleLearners: "",
        maleLearners: "",
        femaleTeachers: "",
        maleTeachers: "",
    })

    // Når man starter inspeksjon fra Planner
    const handleStartInspection = (school) => {
        setSelectedSchool(school)
        setActive("form")
    }

    // Når brukeren trykker Submit Inspection
    const handleSubmitInspection = (values) => {
        // Beregn ratios og GPI automatisk
        const learners = parseFloat(values.learners) || 0
        const teachers = parseFloat(values.teachers) || 0
        const classrooms = parseFloat(values.classrooms) || 0
        const toilets = parseFloat(values.toilets) || 0
        const textbooks = parseFloat(values.textbooks) || 0
        const seats = parseFloat(values.seats) || 0
        const femaleLearners = parseFloat(values.femaleLearners) || 0
        const maleLearners = parseFloat(values.maleLearners) || 0
        const femaleTeachers = parseFloat(values.femaleTeachers) || 0
        const maleTeachers = parseFloat(values.maleTeachers) || 0

        const ratios = {
            seatPerLearner: learners > 0 ? seats / learners : 0,
            textbookPerLearner: learners > 0 ? textbooks / learners : 0,
            learnersPerTeacher: teachers > 0 ? learners / teachers : 0,
            learnersPerClassroom: classrooms > 0 ? learners / classrooms : 0,
            learnersPerToilet: toilets > 0 ? learners / toilets : 0,
            gpi:
                maleLearners > 0 && maleTeachers > 0
                    ? (femaleLearners / maleLearners + femaleTeachers / maleTeachers) / 2
                    : 0,
        }

        const data = {
            school: selectedSchool?.name || "Unknown School",
            values,
            ratios,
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
                <Tab
                    selected={active === "planner"}
                    onClick={() => setActive("planner")}
                >
                    Planner
                </Tab>
                <Tab
                    selected={active === "form"}
                    disabled={!selectedSchool}
                    onClick={() => setActive("form")}
                >
                    Inspection Form
                </Tab>
                <Tab
                    selected={active === "summary"}
                    disabled={!summary}
                    onClick={() => setActive("summary")}
                >
                    Summary
                </Tab>
                <Tab
                    selected={active === "dashboard"}
                    onClick={() => setActive("dashboard")}
                >
                    Dashboard
                </Tab>
            </TabBar>

            {active === "planner" && (
                <PlannerView
                    inspections={inspections}
                    onStartInspection={handleStartInspection}
                />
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

            {active === "dashboard" && (
                <DashboardView inspections={inspections} />
            )}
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
