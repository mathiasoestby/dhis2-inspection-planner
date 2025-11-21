import React, { useCallback, useMemo, useState } from "react"
import { Provider } from "@dhis2/app-runtime"
import { CssReset, TabBar, Tab, Box, CssVariables } from "@dhis2/ui"

import PlannerView from "./PlannerView"
import InspectionForm from "./InspectionForm"
import DashboardView from "./DashboardView"
import ReportSummary from "./ReportSummary"

const runtimeConfig = {
    baseUrl: "https://research.im.dhis2.org/in5320g15",
    apiVersion: 40,
}

const ROUTES = {
    PLANNER: "planner",
    FORM: "form",
    SUMMARY: "summary",
    DASHBOARD: "dashboard",
}

export function AppContent() {
    const [active, setActive] = useState(ROUTES.PLANNER)
    const [selectedSchool, setSelectedSchool] = useState(null)
    const [inspections, setInspections] = useState([])
    const [summary, setSummary] = useState(null)
    const [formData, setFormData] = useState({})

    // Start ny inspeksjon fra Planner
    const handleStartInspection = useCallback((school) => {
        setSelectedSchool(school || null)
        setFormData({})
        setSummary(null)
        setActive(ROUTES.FORM)
    }, [])
 

    // Robust parser for tall
    const toNum = (v) => {
        if (v === "" || v === null || v === undefined) return 0
        const n = Number(v)
        return Number.isFinite(n) ? n : 0
    }

    // Submit fra InspectionForm
    const handleSubmitInspection = useCallback((values) => {
        // Defensive: sikre at vi alltid får et objekt
        const v = values || {}

        const learners = toNum(v.learners)
        const teachers = toNum(v.teachers)
        const classrooms = toNum(v.classrooms)
        const toilets = toNum(v.toilets)
        const textbooks = toNum(v.textbooks)
        const seats = toNum(v.seats)

        const femaleLearners = toNum(v.femaleLearners)
        const maleLearners = toNum(v.maleLearners)
        const femaleTeachers = toNum(v.femaleTeachers)
        const maleTeachers = toNum(v.maleTeachers)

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

        const standards = {
            seatPerLearner: { cmp: ">=", target: 1 },
            textbookPerLearner: { cmp: ">=", target: 1 },
            learnersPerTeacher: { cmp: "<", target: 45 },
            learnersPerClassroom: { cmp: "<", target: 53 },
            learnersPerToilet: { cmp: "<", target: 25 },
            gpi: { cmp: "≈", target: 1, tolerance: 0.2 },
        }

        const ok = {
            seatPerLearner: ratios.seatPerLearner >= 1,
            textbookPerLearner: ratios.textbookPerLearner >= 1,
            learnersPerTeacher: ratios.learnersPerTeacher < 45,
            learnersPerClassroom: ratios.learnersPerClassroom < 53,
            learnersPerToilet: ratios.learnersPerToilet < 25,
            gpi: ratios.gpi >= 0.8 && ratios.gpi <= 1.2,
        }

        const data = {
            school: selectedSchool?.name || "Unknown School",
            schoolId: selectedSchool?.id || null,
            reportDate: v.reportDate || null,
            complete: Boolean(v.complete),
            // NB: notes lagres lokalt i InspectionForm; hvis du vil ha dem her,
            // legg dem inn i formData der og send som values.notes
            notes: v.notes || "",
            values: v,
            ratios,
            standards,
            ok,
            submittedAt: new Date().toISOString(),
        }

        // Oppdater state og naviger — viktig: gjør i riktig rekkefølge
        setInspections((prev) => [...prev, data])
        setSummary(data)
        setActive(ROUTES.SUMMARY)
    }, [selectedSchool])

    // Ferdig med oppsummering → dashboard
    const handleSummaryDone = useCallback(() => {
        setActive(ROUTES.DASHBOARD)
        // valgfritt: reset form og valgt skole hvis du vil tvinge ny flyt
        // setSelectedSchool(null)
        // setFormData({})
    }, [])

    const plannerDisabled = false
    const formDisabled = !selectedSchool
    const summaryDisabled = !summary
    const dashboardDisabled = false

    const tabBar = useMemo(
        () => (
            <TabBar>
                <Tab selected={active === ROUTES.PLANNER} onClick={() => setActive(ROUTES.PLANNER)} disabled={plannerDisabled}>
                    Planner
                </Tab>
                <Tab selected={active === ROUTES.FORM} onClick={() => !formDisabled && setActive(ROUTES.FORM)} disabled={formDisabled}>
                    Inspection Form
                </Tab>
                <Tab selected={active === ROUTES.SUMMARY} onClick={() => !summaryDisabled && setActive(ROUTES.SUMMARY)} disabled={summaryDisabled}>
                    Summary
                </Tab>
                <Tab selected={active === ROUTES.DASHBOARD} onClick={() => setActive(ROUTES.DASHBOARD)} disabled={dashboardDisabled}>
                    Dashboard
                </Tab>
            </TabBar>
        ),
        [active, plannerDisabled, formDisabled, summaryDisabled, dashboardDisabled]
    )
    console.log("school:", selectedSchool);
    return (
        <Box padding="16px">
            {tabBar}

            {active === "planner" && (
                <PlannerView onStartInspection={handleStartInspection} />
            )}

            {active === ROUTES.FORM && selectedSchool && (
                <InspectionForm
                    key={selectedSchool?.id || "form"}   // key tvinger remount når skole byttes
                    school={selectedSchool}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmitInspection}
                />
            )}

            {active === ROUTES.SUMMARY && summary && (
                <ReportSummary summary={summary} onDone={handleSummaryDone} />
            )}

            {active === ROUTES.DASHBOARD && (
                <DashboardView inspections={inspections} />
            )}
        </Box>
    )
}

export default function App() {
    return (
        <Provider config={runtimeConfig}>
            <CssReset />
            <CssVariables colors spacers />
            <AppContent />
        </Provider>
    )
}
