import React, { useCallback, useMemo, useState } from "react"
import { Provider } from "@dhis2/app-runtime"
import { CssReset, TabBar, Tab, Box, CssVariables } from "@dhis2/ui"

import PlannerView from "./PlannerView"
import InspectionForm from "./InspectionForm"
import DashboardView from "./DashboardView"
import ReportSummary from "./ReportSummary"

// ------------------------------------------------------------
// DHIS2 RUNTIME CONFIG
// ------------------------------------------------------------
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

// ------------------------------------------------------------
// VALUE SANITIZERS
// ------------------------------------------------------------
const toNum = (v) => {
    if (v === "" || v === null || v === undefined) return 0
    const n = Number(v)
    return Number.isFinite(n) ? n : 0
}

const ratingMap = {
    "1": "Strongly disagree",
    "2": "Disagree",
    "3": "Undecided",
    "4": "Agree",
    "5": "Strongly agree",
}

// ------------------------------------------------------------
// MAIN APP CONTENT
// ------------------------------------------------------------
export function AppContent() {
    const [active, setActive] = useState(ROUTES.PLANNER)
    const [selectedSchool, setSelectedSchool] = useState(null)
    const [inspections, setInspections] = useState([])
    const [summary, setSummary] = useState(null)
    const [formData, setFormData] = useState({})

    // ------------------------------------------------------------
    // Start inspection
    // ------------------------------------------------------------
    const handleStartInspection = useCallback((school) => {
        setSelectedSchool(school)
        setFormData({})
        setSummary(null)
        setActive(ROUTES.FORM)
    }, [])

    // ------------------------------------------------------------
    // SUBMIT inspection (from InspectionForm)
    // ------------------------------------------------------------
    const handleSubmitInspection = useCallback(
        (values) => {
            const v = values || {}

            // -----------------------------------------
            // Basic numeric fields
            // -----------------------------------------
            const learners = toNum(v.learners)
            const teachers = toNum(v.teachers)
            const classrooms = toNum(v.classrooms)
            const seats = toNum(v.seats)

            // -----------------------------------------
            // Textbooks (sum of the 5)
            // -----------------------------------------
            const textbooksEnglish = toNum(v.textbooksEnglish)
            const textbooksIntegrated = toNum(v.textbooksIntegrated)
            const textbooksMaths = toNum(v.textbooksMaths)
            const textbooksSES = toNum(v.textbooksSES)
            const textbooksScience = toNum(v.textbooksScience)

            const totalTextbooks =
                textbooksEnglish +
                textbooksIntegrated +
                textbooksMaths +
                textbooksSES +
                textbooksScience

            // -----------------------------------------
            // Toilets (sum of 3)
            // -----------------------------------------
            const toiletsBoys = toNum(v.toiletsBoys)
            const toiletsGirls = toNum(v.toiletsGirls)
            const toiletsTeachers = toNum(v.toiletsTeachers)

            const totalToilets =
                toiletsBoys + toiletsGirls + toiletsTeachers

            // -----------------------------------------
            // RATIOS
            // -----------------------------------------
            const ratios = {
                seatPerLearner: learners > 0 ? seats / learners : 0,
                textbookPerLearner:
                    learners > 0 ? totalTextbooks / learners : 0,
                learnersPerTeacher:
                    teachers > 0 ? learners / teachers : 0,
                learnersPerClassroom:
                    classrooms > 0 ? learners / classrooms : 0,
                learnersPerToilet:
                    totalToilets > 0 ? learners / totalToilets : 0,
            }

            // -----------------------------------------
            // QUALITY RULES
            // -----------------------------------------
            const standards = {
                seatPerLearner: { cmp: ">=", target: 1 },
                textbookPerLearner: { cmp: ">=", target: 1 },
                learnersPerTeacher: { cmp: "<", target: 45 },
                learnersPerClassroom: { cmp: "<", target: 53 },
                learnersPerToilet: { cmp: "<", target: 25 },
            }

            const ok = {
                seatPerLearner: ratios.seatPerLearner >= 1,
                textbookPerLearner: ratios.textbookPerLearner >= 1,
                learnersPerTeacher: ratios.learnersPerTeacher < 45,
                learnersPerClassroom: ratios.learnersPerClassroom < 53,
                learnersPerToilet: ratios.learnersPerToilet < 25,
            }

            // -----------------------------------------
            // Convert rating fields
            // -----------------------------------------
            const convertRatings = (val) =>
                ratingMap[val] || val

            const ratingConverted = {
                libraryCondition: convertRatings(v.libraryCondition),
                computerLabCondition: convertRatings(
                    v.computerLabCondition
                ),
                electricityCondition: convertRatings(
                    v.electricityCondition
                ),
                handwashCondition: convertRatings(
                    v.handwashCondition
                ),
                yardCondition: convertRatings(v.yardCondition),
            }

            // -----------------------------------------
            // FINAL SUMMARY OBJECT
            // -----------------------------------------
            const data = {
                school: selectedSchool?.name || "Unknown School",
                schoolId: selectedSchool?.id || null,
                reportDate: v.reportDate || null,
                complete: Boolean(v.complete),
                notes: v.notes || "",
                values: {
                    ...v,
                    // computed detail values for summary
                    totalTextbooks,
                    totalToilets,
                    ratings: ratingConverted,
                },
                ratios,
                standards,
                ok,
                submittedAt: new Date().toISOString(),
            }

            setInspections((prev) => [...prev, data])
            setSummary(data)
            setActive(ROUTES.SUMMARY)
        },
        [selectedSchool]
    )

    const handleSummaryDone = useCallback(() => {
        setActive(ROUTES.DASHBOARD)
    }, [])

    // ------------------------------------------------------------
    // TAB UI STATE
    // ------------------------------------------------------------
    const plannerDisabled = false
    const formDisabled = !selectedSchool
    const summaryDisabled = !summary
    const dashboardDisabled = false

    const tabBar = useMemo(
        () => (

            <TabBar>
                <Tab
                    selected={active === ROUTES.PLANNER}
                    onClick={() => setActive(ROUTES.PLANNER)}
                >
                    Planner
                </Tab>

                <Tab
                    selected={active === ROUTES.FORM}
                    disabled={formDisabled}
                    onClick={() => !formDisabled && setActive(ROUTES.FORM)}
                >
                    Inspection Form
                </Tab>

                <Tab
                    selected={active === ROUTES.SUMMARY}
                    disabled={summaryDisabled}
                    onClick={() =>
                        !summaryDisabled && setActive(ROUTES.SUMMARY)
                    }
                >
                    Summary
                </Tab>

                <Tab
                    selected={active === ROUTES.DASHBOARD}
                    onClick={() => setActive(ROUTES.DASHBOARD)}
                >
                    Dashboard
                </Tab>
            </TabBar>
        ),
        [active, formDisabled, summaryDisabled]
    )

    return (
        <Box padding="16px">
            {tabBar}

            {active === ROUTES.PLANNER && (
                <PlannerView onStartInspection={handleStartInspection} />
            )}

            {active === ROUTES.FORM && selectedSchool && (
                <InspectionForm
                    key={selectedSchool?.id}
                    school={selectedSchool}
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmitInspection}
                />
            )}

            {active === ROUTES.SUMMARY && summary && (
                <ReportSummary
                    summary={summary}
                    onDone={handleSummaryDone}
                />
            )}

            {active === ROUTES.DASHBOARD && (
                <DashboardView inspections={inspections} />
            )}
        </Box>
    )
}

// ------------------------------------------------------------
// MAIN APP WRAPPER
// ------------------------------------------------------------
export default function App() {
    return (
        <Provider config={runtimeConfig}>
            <CssReset />
            <CssVariables colors spacers />
            <AppContent />
        </Provider>
    )
}
