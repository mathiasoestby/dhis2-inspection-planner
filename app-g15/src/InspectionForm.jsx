import { useEffect, useMemo, useRef, useState } from "react"
import { useDataEngine } from "@dhis2/app-runtime"
import {
    Box,
    Button,
    InputField,
    Divider,
    SingleSelect,
    SingleSelectOption,
    FieldGroup,
    Radio,
    Help,
    TextAreaField,
    Tag,
    colors,
    spacers,
    theme,
    elevations,
    Legend,
    ButtonStrip,
} from "@dhis2/ui"
import { Field, Form, FormSpy } from "react-final-form"
import styles from './InspectionForm.module.css'

// -------------------- DHIS2 CONFIG --------------------

// Program and programStage used for inspections
const TRACKER_PROGRAM_ID = "UxK2o06ScIe"
const TRACKER_PROGRAM_STAGE_ID = "eJiBjm9Rl7E"

const AddNoteMutation = {
    type: "create",
    resource: "",   // placeholder, will override in mutate()
    data: ({ value }) => ({ value }),
};

// Mutation to create a tracker event
const EventMutation = {
    resource: "tracker",
    type: "create",
    data: ({ program, programStage, orgUnit, occurredAt, dataValues }) => ({
        events: [
            {
                program,
                programStage,
                orgUnit,
                status: "COMPLETED",
                occurredAt,
                storedBy: "admin",
                dataValues,
            },
        ],
    }),
}

// Fetches the latest inspection event for a school to prefill
const latestInspectionQuery = {
    events: {
        resource: "tracker/events",
        params: ({ orgUnit }) => ({
            program: TRACKER_PROGRAM_ID,
            orgUnit,
            order: "occurredAt:desc",
            pageSize: 1,
            fields: "event,occurredAt,dataValues[dataElement,value]",
        }),
    },
}

// -------------------- FIELD <-> DATAELEMENT MAPPING --------------------
// Each form value maps to a dataElement ID in DHIS2.

const FIELD_TO_DE = {
    // Basic info
    reportDate: null, // vi bruker occurredAt som “dato for inspeksjon”

    // Learning Environment – core numbers
    learners: "LdcdlvtOqCa", // Number of learners
    teachers: "iuQ2iVheUjf", // bruker én lærer-DE som “total teachers”
    seats: "fOQLJZXaGc0", // Seats actual - SSE
   
    // Textbooks – per subject
    textbooksEnglishCHK: "xiaOnejpgdY", // CHK English Textbooks
    textbooksIntegratedScience: "g7b1iutNl9v", // Textbooks Integrated Science
    textbooksMaths: "jJMhXmFIysR", // Textbooks Maths
    textbooksSES: "NlZm4uNDbUr", // Textbooks SES
    textbooksScience: "LUf2YUKvsIX", // Textbooks Science

    // Toilets – separate fields
    toiletsBoys: "QXcKg7GSr4e", // CHK Toilet for boys
    toiletsGirls: "OGmIo4kFUYr", // CHK Toilet for girls

    // Infrastructure
    classrooms: "ya5SyA5hej4", // Classrooms
    cleanClassrooms: "XIgpDhDC4Ol", // Classrooms clean
    library: "Y6DQqwTdhiZ",
    libraryCondition: "IAomDvMcUDr",
    computerLab: "Nvp4hIbXrzF",
    computerLabCondition: "gzhjCMe7OyS",
    electricity: "IKiSAA19Xvl",
    electricityCondition: "MH2eDd7qWxR",
    handwash: "n9KwS4rY2HC",
    handwashCondition: "ie3bFiVatHT",
    yard: "XThfmg6f2oC",
    yardCondition: "JzZfwXtdL6G",

    // Notes – client-side only
    notes: null,
}

// -------------------- MAPPING-FUNKSJONER --------------------

// DHIS2 Tracker -> form values
function mapTrackerValuesToForm(dataValues = []) {
    const mapped = {}

    for (const dv of dataValues) {
        const fieldName = Object.keys(FIELD_TO_DE).find(
            (key) => FIELD_TO_DE[key] === dv.dataElement
        )
        if (!fieldName) continue
        mapped[fieldName] = dv.value
    }

    return mapped
}

// Form values -> tracker dataValues[]
function mapFormToTracker(values = {}) {
    const dataValues = []

    Object.entries(FIELD_TO_DE).forEach(([field, dataElement]) => {
        if (!dataElement) return
        const value = values[field]
        if (value === undefined || value === null || value === "") return

        dataValues.push({
            dataElement,
            value,
        })
    })

    return dataValues
}

// -------------------- UI STYLES + VALIDERING --------------------

const containerStyle = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    backgroundColor: colors.grey050,
    minHeight: 'calc(100vh - 64px)',
    padding: spacers.dp24,
}

const cardStyle = {
    background: 'white',
    border: `1px solid ${colors.grey400}`,
    borderRadius: 8,
    boxShadow: elevations.e200,
    padding: `${spacers.dp48} ${spacers.dp64}`,
    maxWidth: 1000,
    width: '100%',
    margin: `${spacers.dp32} auto`,
    lineHeight: 1.2,
}

const sectionStyle = {
    background: 'white',
    border: '0',
    borderRadius: 6,
    padding: `${spacers.dp8} 0`,
    marginBottom: spacers.dp4,
}

const fieldErrorStyle = {
    color: theme.error,
    margin: `${spacers.dp4} 0 0 0`,
    fontSize: '0.875rem', 
}

const fieldSpacingStyle = {
    marginBottom: spacers.dp12,
}

const shouldShowError = (meta) => Boolean(meta?.error && (meta.touched || meta.submitFailed))

const renderFieldError = (meta) => (shouldShowError(meta) ? <p style={fieldErrorStyle}>{meta.error}</p> : null)

const isBlank = (value) =>
    value === undefined || value === null || (typeof value === "string" && value.trim() === "")

const ratingOptions = [
    { label: "Strongly disagree", value: "1" },
    { label: "Disagree", value: "2" },
    { label: "Undecided", value: "3" },
    { label: "Agree", value: "4" },
    { label: "Strongly agree", value: "5" },
]

// All numeric fields – including textbooks + toilets
const numericFields = [
    "learners",
    "teachers",
    "seats",
    "classrooms",
    "cleanClassrooms",
    "textbooksEnglishCHK",
    "textbooksIntegratedScience",
    "textbooksMaths",
    "textbooksSES",
    "textbooksScience",
    "toiletsBoys",
    "toiletsGirls",
]

const requiredNumericMessages = {
    learners: "Please enter the number of learners.",
    teachers: "Please enter the number of teachers.",
    seats: "Please enter the number of seats/desks.",
    classrooms: "Please enter the number of classrooms.",
    cleanClassrooms: "Please enter the number of classrooms that are clean and secure.",

    textbooksEnglishCHK: "Please enter the number of English textbooks.",
    textbooksIntegratedScience: "Please enter the number of Integrated Science textbooks.",
    textbooksMaths: "Please enter the number of Maths textbooks.",
    textbooksSES: "Please enter the number of SES textbooks.",
    textbooksScience: "Please enter the number of Science textbooks.",

    toiletsBoys: "Please enter the number of toilets for boys.",
    toiletsGirls: "Please enter the number of toilets for girls.",
}

const requiredRadioMessages = {
    library: "Please specify if the school has a library.",
    computerLab: "Please specify if the school has a computer lab.",
    electricity: "Please specify if the school has stable electricity.",
    handwash: "Please specify if the school has handwashing facilities.",
    yard: "Please specify if the school has a yard or playground.",
}

const learningFields = [
    { name: "learners", label: "Number of learners" },
    { name: "teachers", label: "Number of teachers" },
    { name: "seats", label: "Number of seats/desks" },
    { name: "classrooms", label: "Total number of classrooms" },
    { name: "cleanClassrooms", label: "Number of classrooms that are clean and secure" },
]

const deepEqual = (a, b) => JSON.stringify(a ?? {}) === JSON.stringify(b ?? {})

const validateInspection = (values = {}) => {
    const errors = {}

    if (!values.reportDate) {
        errors.reportDate = "Please select a report date."
    }

    Object.entries(requiredNumericMessages).forEach(([field, message]) => {
        if (isBlank(values[field])) {
            errors[field] = message
        }
    })

    numericFields.forEach((field) => {
        const rawValue = values[field]
        if (rawValue === undefined || rawValue === null) {
            return
        }
        if (errors[field]) {
            return
        }

        const normalizedValue = typeof rawValue === "string" ? rawValue.trim() : rawValue
        if (normalizedValue === "") {
            return
        }

        const parsed = Number(normalizedValue)
        if (Number.isNaN(parsed)) {
            errors[field] = "This must be a number."
        } else if (parsed < 0) {
            errors[field] = "This value cannot be negative."
        }
    })

    if (
        !errors.cleanClassrooms &&
        !errors.classrooms &&
        !isBlank(values.cleanClassrooms) &&
        !isBlank(values.classrooms)
    ) {
        const clean = Number(values.cleanClassrooms)
        const total = Number(values.classrooms)
        if (!Number.isNaN(clean) && !Number.isNaN(total) && clean > total) {
            errors.cleanClassrooms = "Clean classrooms cannot exceed total classrooms."
        }
    }

    Object.entries(requiredRadioMessages).forEach(([field, message]) => {
        if (isBlank(values[field])) {
            errors[field] = message
        }
    })

    return errors
}

// Sync form data up to parent (Planner) if setFormData is provided
const FormDataSync = ({ onChange }) => {
    const latestValues = useRef(null)
    return (
        <FormSpy subscription={{ values: true }}>
            {({ values }) => {
                latestValues.current = values
                return null
            }}
        </FormSpy>
    )
}

// Scroll to top on submit error
const ScrollOnError = ({ targetRef }) => {
    const hasScrolled = useRef(false)

    return (
        <FormSpy subscription={{ submitFailed: true, errors: true }}>
            {({ submitFailed, errors }) => {
                const hasErrors = errors && Object.keys(errors).length > 0
                if (!submitFailed || !hasErrors) {
                    hasScrolled.current = false
                    return null
                }
                if (!hasScrolled.current && targetRef?.current) {
                    hasScrolled.current = true
                    targetRef.current.scrollIntoView({ behavior: "smooth" })
                }
                return null
            }}
        </FormSpy>
    )
}

const RatingSelect = ({ name, label }) => (
    <Field name={name}>
        {({ input }) => (
            <SingleSelect
                label={label}
                selected={input.value || ""}
                onChange={({ selected }) => input.onChange(selected)}
                onBlur={input.onBlur}
                onFocus={input.onFocus}
            >
                {ratingOptions.map((option) => (
                    <SingleSelectOption key={option.value} {...option} />
                ))}
            </SingleSelect>
        )}
    </Field>
)

// -------------------- MAIN COMPONENT --------------------

export default function InspectionForm({ school, onSubmit, formData = {}, setFormData, submitting = false, onCancel }) {
    const today = new Date().toLocaleDateString()
    const [saving, setSaving] = useState(false)
    const [newNote, setNewNote] = useState("")
    const [addingNote, setAddingNote] = useState(false)
    const topRef = useRef(null)
    const dataEngine = useDataEngine()
    const [prefillValues, setPrefillValues] = useState({})
    const [prefillState, setPrefillState] = useState({
        loading: false,
        occurredAt: null,
        error: null,
    })

    const initialValues = useMemo(
        () => {
            const safeNotes = Array.isArray(formData.notes) ? formData.notes : []
            return {
                ...prefillValues,
                ...formData,
                notes: safeNotes,
                complete: Boolean(formData.complete),
            }
        },
        [formData, prefillValues]
    )

    // Prefill: fetch latest tracker event for selected school
    useEffect(() => {
        let cancelled = false
        if (!school?.id) {
            setPrefillValues({})
            setPrefillState({ loading: false, occurredAt: null, error: null })
            return
        }

        setPrefillState({ loading: true, occurredAt: null, error: null })

        const loadPrefill = async () => {
            try {
                const response = await dataEngine.query(latestInspectionQuery, {
                    variables: { orgUnit: school.id },
                })
                if (cancelled) return
                const event = response?.events?.events?.[0]
                if (event?.dataValues?.length) {
                    const mapped = mapTrackerValuesToForm(event.dataValues)
                    setPrefillValues(mapped)
                    setPrefillState({
                        loading: false,
                        occurredAt: event.occurredAt || null,
                        error: null,
                    })
                } else {
                    setPrefillValues({})
                    setPrefillState({ loading: false, occurredAt: null, error: null })
                }
            } catch (error) {
                if (cancelled) return
                setPrefillValues({})
                setPrefillState({ loading: false, occurredAt: null, error })
            }
        }

        loadPrefill()

        return () => {
            cancelled = true
        }
    }, [dataEngine, school?.id])

    const persistFormData = typeof setFormData === "function" ? setFormData : null

    const handleSubmitForm = async (values) => {
        setSaving(true)
        try {
            const dataValues = mapFormToTracker(values)

            const variables = {
                program: TRACKER_PROGRAM_ID,
                programStage: TRACKER_PROGRAM_STAGE_ID,
                orgUnit: school?.id,
                occurredAt: new Date(values.reportDate),
                dataValues,
            }

            const result = await dataEngine.mutate(EventMutation, { variables })
            console.log(result, "Saved inspection to DHIS2")

            if (typeof onSubmit === "function") {
                await Promise.resolve(onSubmit(values, result))
            }

            const jobId = result?.response?.id;
            if (!jobId) throw new Error("Missing jobId from event creation");

            // 2️⃣ Fetch job report → get event UID
            const report = await dataEngine.query({
                report: {
                    resource: `tracker/jobs/${jobId}/report`
                }
            });

            const eventUid = report?.report?.bundleReport?.typeReportMap?.EVENT?.objectReports?.[0]?.uid;
            if(eventUid){
                console.log("uid", eventUid);
                const getNoteResource = (eventId) =>
                    `tracker/events/${eventId}/note`;

                for(const note of values.notes || []) {
                    console.log("doing note", note);
                    await dataEngine.mutate(
                        { ...AddNoteMutation, resource: getNoteResource(eventUid) },
                        { variables: { value: note.text } }
                    );
                }
            }

        } catch (err) {
            console.error("Failed to save inspection to DHIS2", err)
            alert("Failed to save inspection — check console for details.")
        } finally {
            setSaving(false)
        }
    }

    // Notes – client-side only
    const handleAddNote = (form, notes = []) => {
        if (!newNote.trim()) return
            const note = { id: Date.now(), text: newNote.trim(), date: new Date().toLocaleString() }
        form.change("notes", [note, ...notes])
        setNewNote("")
        setAddingNote(false)
    }

    const handleCancel = (form) => {
        console.log("cancel");
        form.restart({})
        if (persistFormData) {
            persistFormData({})
        }
        setAddingNote(false)
        setNewNote("")

        // Tell parent to switch view
        if (typeof onCancel === "function") {
            console.log("cancelling");
            onCancel()
        }
    }

    return (
        <div style={containerStyle}>
            <Form
                onSubmit={handleSubmitForm}
                validate={validateInspection}
                initialValues={initialValues}
                initialValuesEqual={deepEqual}
                keepDirtyOnReinitialize
            >
                {({ handleSubmit, form, values, submitting: formSubmitting }) => {
                    const notes = values?.notes || []
                    const disableActions = saving || submitting || formSubmitting

                    return (
                        <form ref={topRef} style={cardStyle} onSubmit={handleSubmit}>
                            <ScrollOnError targetRef={topRef} />
                            {persistFormData && <FormDataSync onChange={persistFormData} />}

                            <h2
                                style={{
                                    marginTop: 0,
                                    marginBottom: spacers.dp12,
                                    fontSize: '1.5rem',
                                    fontWeight: 600,
                                }}
                            >
                                {school?.name || "Metema"} - School Inspection Form
                            </h2>
                            <p style={{ color: colors.grey700, marginBottom: spacers.dp32, fontSize: "1rem" }}>
                                Inspection date: {today}
                            </p>
                            {(prefillState.loading || prefillState.occurredAt || prefillState.error) && (
                                <div style={{ marginBottom: spacers.dp16 }}>
                                    {prefillState.loading && <Tag neutral>Loading latest DHIS2 tracker values…</Tag>}
                                    {!prefillState.loading && prefillState.occurredAt && (
                                        <Tag neutral>
                                            Prefilled from tracker event on{" "}
                                            {new Date(prefillState.occurredAt).toLocaleDateString()}
                                        </Tag>
                                    )}
                                    {prefillState.error && (
                                        <Help error>
                                            Could not load DHIS2 values - enter measurements manually.
                                        </Help>
                                    )}
                                </div>
                            )}

                            <Divider margin={`${spacers.dp4} 0`} />

                            {/* BASIC INFO */}
                            <div style={sectionStyle}>
                                <h4 style={{ marginTop: 0 }}>Basic Information</h4>
                                <Field name="reportDate">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <InputField
                                                className={styles.marginBottom}
                                                required
                                                label="Report date"
                                                type="date"
                                                value={input.value || ""}
                                                onChange={({ value }) => input.onChange(value)}
                                                onBlur={input.onBlur}
                                                onFocus={input.onFocus}
                                                error={showError}
                                                validationText={showError ? meta.error : ""}
                                            />
                                        )
                                    }}
                                </Field>
                                <InputField required label="Organisation unit" value={school?.parent || ""} disabled />
                            </div>

                            {/* LEARNING ENVIRONMENT  */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp8} 0`} />
                                <h4 style={{ marginTop: 0 }}>Learning Environment</h4>

                                {learningFields.map((field) => (
                                    <Field key={field.name} name={field.name} >
                                        {({ input, meta }) => {
                                            const showError = shouldShowError(meta)
                                            return (
                                                <div style={fieldSpacingStyle}>
                                                    <InputField
                                                        label={field.label}
                                                        type="number"
                                                        value={input.value || ""}
                                                        onChange={({ value }) => input.onChange(value)}
                                                        onBlur={input.onBlur}
                                                        onFocus={input.onFocus}
                                                        error={showError}
                                                        validationText={showError ? meta.error : ""}
                                                        dense
                                                    />
                                                </div>
                                            )
                                        }}
                                    </Field>
                                ))}
                            </div>
                            {/* Textbooks */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp12} 0`} />
                                <h4 style={{ marginTop: 0, marginBottom: spacers.dp8 }}>
                                    Textbooks (per subject)
                                </h4>

                                <Field name="textbooksEnglishCHK">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="English textbooks"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Field name="textbooksIntegratedScience">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="Integrated Science textbooks"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Field name="textbooksMaths">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="Maths textbooks"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Field name="textbooksSES">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="SES textbooks"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Field name="textbooksScience">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="Science textbooks"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>
                            </div>

                            {/* INFRASTRUCTURE AND FACILITIES */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp12} 0`} />
                                <h4 style={{ marginTop: 0 }}>Infrastructure and Facilities</h4>

                                <Field name="library">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Legend
                                                    className={styles.marginBottom}>
                                                        Does the school have a dedicated library?</Legend>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    value="true"
                                                    checked={input.value === "true"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    value="false"
                                                    checked={input.value === "false"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.library === "true" && (
                                    <>
                                        <Legend className={styles.marginTopBottom}>The library is in good condition.</Legend>
                                        <RatingSelect name="libraryCondition" label="Library condition (1–5)" />
                                    </>
                                )}

                                <Divider margin={`${spacers.dp12} 0`} />

                                <Field name="computerLab">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Legend className={styles.marginBottom}>Does the school have a computer lab available for learners?</Legend>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    value="true"
                                                    checked={input.value === "true"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    value="false"
                                                    checked={input.value === "false"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.computerLab === "true" && (
                                    <>
                                        <Legend className={styles.marginTopBottom}>The computer lab is in good condition.</Legend>
                                        <RatingSelect name="computerLabCondition" label="Computer lab condition (1–5)" />
                                    </>
                                )}

                                <Divider margin={`${spacers.dp12} 0`} />

                                <Field name="electricity">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Legend className={styles.marginBottom}>Does the school have a stable electricity supply?</Legend>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    value="true"
                                                    checked={input.value === "true"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    value="false"
                                                    checked={input.value === "false"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.electricity === "true" && (
                                    <>
                                        <Legend className={styles.marginTopBottom}>The electricity supply is in good condition. </Legend>
                                        <RatingSelect name="electricityCondition" label="Electricity condition (1–5)" />
                                    </>
                                )}
                            </div>

                            {/* HYGIENE AND SANITATION */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp12} 0`} />
                                <h4 style={{ marginTop: 0 }}>Hygiene and Sanitation</h4>

                                <Field name="toiletsBoys">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="Toilets for boys"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Field name="toiletsGirls">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <div style={fieldSpacingStyle}>
                                                <InputField
                                                    label="Toilets for girls"
                                                    type="number"
                                                    value={input.value || ""}
                                                    onChange={({ value }) => input.onChange(value)}
                                                    onBlur={input.onBlur}
                                                    onFocus={input.onFocus}
                                                    error={showError}
                                                    validationText={showError ? meta.error : ""}
                                                    dense
                                                />
                                            </div>
                                        )
                                    }}
                                </Field>

                                <Divider margin={spacers.dp4} />

                                <Field name="handwash">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Legend className={styles.marginBottom}>Does the school have handwashing facilities?</Legend>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    value="true"
                                                    checked={input.value === "true"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    value="false"
                                                    checked={input.value === "false"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.handwash === "true" && (
                                    <>
                                        <Legend className={styles.marginTopBottom}>The handwashing facilities are in good condition. </Legend>
                                        <RatingSelect
                                            name="handwashCondition"
                                            label="Handwashing facilities condition (1-5)"
                                        />
                                    </>
                                )}
                            </div>

                            {/* SAFETY AND ENVIRONMENT */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp12} 0`} />
                                <h4 style={{ marginTop: 0 }}>Safety and Environment</h4>
                                <Field name="yard">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Legend className={styles.marginBottom}>Does the school have a yard or playground area?</Legend>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    value="true"
                                                    checked={input.value === "true"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    value="false"
                                                    checked={input.value === "false"}
                                                    onChange={({ value }) => {
                                                        input.onChange(value)
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.yard === "true" && (
                                    <>
                                        <Legend className={styles.marginTopBottom}>The yard/playground is kept clean, tidy and safe. </Legend>
                                        <RatingSelect name="yardCondition" label="Yard/playground condition (1–5)" />
                                    </>
                                )}
                            </div>

                            {/* NOTES */}
                            <div style={sectionStyle}>
                                <Divider margin={`${spacers.dp24} 0`} />
                                <h4 style={{ marginTop: 0 }}>Notes</h4>
                                {addingNote ? (
                                    <Box>
                                        <TextAreaField
                                            label="Write note"
                                            value={newNote}
                                            onChange={({ value }) => setNewNote(value)}
                                        />

                                        <Box marginTop={`${spacers.dp8}`}>
                                            <ButtonStrip>
                                                <Button
                                                    small
                                                    type="button"
                                                    onClick={() => handleAddNote(form, notes)}
                                                >
                                                    Add note
                                                </Button>
                                                <Button
                                                    small
                                                    secondary
                                                    type="button"
                                                    onClick={() => {
                                                        setAddingNote(false)
                                                        setNewNote("")
                                                    }}
                                                >
                                                    Cancel
                                                </Button>
                                            </ButtonStrip>
                                        </Box>
                                    </Box>
                                ) : (
                                    <Button small secondary type="button" onClick={() => setAddingNote(true)}>
                                        Write note
                                    </Button>
                                )}
                                {notes.length === 0 ? (
                                    <p style={{ color: colors.grey700 }}>No notes added yet.</p>
                                ) : (
                                    notes.map((n) => (

                                        
                                        <div style={{ padding:`${spacers.dp8} 0`, borderBottom: `1px solid ${colors.blue050}`}} key={n.id}>
                                            <Box key={n.id}>
                                                <p style={{ margin: "0 0 4px 0 "}}>{n.text}</p>
                                                <Tag neutral>{n.date}</Tag>
                                            </Box>
                                        </div>
                                    ))
                                )}
                            </div>

                            <Divider margin={`${spacers.dp12} 0`} />

                            {/* ACTION BUTTONS */}
                            <div style={sectionStyle}>

                                <Box marginTop={`${spacers.dp16}`}>
                                    <ButtonStrip>
                                        <Button
                                            secondary
                                            type="button"
                                            onClick={() => handleCancel(form)}
                                            disabled={disableActions}
                                        >
                                            Cancel
                                        </Button>
                                        <Button primary type="submit" disabled={disableActions}>
                                            {disableActions ? "Saving to School Inspection..." : "Save and exit"}
                                        </Button>
                                    </ButtonStrip>
                                </Box>
                            </div>
                        </form>
                    )
                }}
            </Form>
        </div>
    )
}
