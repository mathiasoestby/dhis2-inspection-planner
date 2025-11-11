import React, { useMemo, useRef, useState } from "react"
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
} from "@dhis2/ui"
import { Field, Form, FormSpy } from "react-final-form"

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
    padding: "48px 56px",
    maxWidth: 1000,
    width: "100%",
    margin: "30px auto",
    lineHeight: 1.5,
}

const sectionStyle = {
    background: "white",
    border: `0px solid ${colors.grey400}`,
    borderRadius: 6,
    padding: `${spacers.dp16}px 0`,
    marginBottom: `${spacers.dp16}px`,
}

const fieldErrorStyle = {
    color: colors.red700,
    margin: "4px 0 0 0",
    fontSize: "0.85rem",
}

const shouldShowError = (meta) => Boolean(meta?.error && (meta.touched || meta.submitFailed))

const renderFieldError = (meta) => (shouldShowError(meta) ? <p style={fieldErrorStyle}>{meta.error}</p> : null)

const isBlank = (value) => value === undefined || value === null || (typeof value === "string" && value.trim() === "")


const ratingOptions = [
    { label: "Strongly disagree", value: "1" },
    { label: "Disagree", value: "2" },
    { label: "Undecided", value: "3" },
    { label: "Agree", value: "4" },
    { label: "Strongly agree", value: "5" },
]

const numericFields = ["learners", "teachers", "textbooks", "seats", "classrooms", "toilets", "cleanToilets"]

const requiredNumericMessages = {
    learners: "Please enter the number of learners.",
    teachers: "Please enter the number of teachers.",
    textbooks: "Please enter the number of textbooks.",
    seats: "Please enter the number of seats/desks.",
    classrooms: "Please enter the number of classrooms.",
    toilets: "Please enter the number of toilets.",
    cleanToilets: "Please enter the number of clean and secure toilets.",
}

const requiredRadioMessages = {
    computerLab: "Please specify if the school has a computer lab.",
    electricity: "Please specify if the school has stable electricity.",
    handwash: "Please specify if the school has handwashing facilities.",
    yard: "Please specify if the school has a yard or playground.",
}

const learningFields = [
    { name: "learners", label: "Number of learners" },
    { name: "teachers", label: "Number of teachers" },
    { name: "textbooks", label: "Number of textbooks" },
    { name: "seats", label: "Number of seats/desks" },
    { name: "classrooms", label: "Total number of classrooms" },
]

const hygieneFields = [
    { name: "toilets", label: "Total number of toilets" },
    { name: "cleanToilets", label: "Number of toilets that are clean and secure" },
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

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
        !errors.cleanToilets &&
        !errors.toilets &&
        !isBlank(values.cleanToilets) &&
        !isBlank(values.toilets)
    ) {
        const clean = Number(values.cleanToilets)
        const total = Number(values.toilets)
        if (!Number.isNaN(clean) && !Number.isNaN(total) && clean > total) {
            errors.cleanToilets = "Clean toilets cannot exceed total toilets."
        }
    }

    Object.entries(requiredRadioMessages).forEach(([field, message]) => {
        if (isBlank(values[field])) {
            errors[field] = message
        }
    })

    return errors
}

const FormDataSync = ({ onChange }) => {
    const previous = useRef()

    return (
        <FormSpy subscription={{ values: true }}>
            {({ values }) => {
                if (typeof onChange === "function" && values && !deepEqual(previous.current, values)) {
                    previous.current = values
                    onChange(values)
                }
                return null
            }}
        </FormSpy>
    )
}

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

export default function InspectionForm({ school, onSubmit, formData = {}, setFormData, submitting = false }) {
    const today = new Date().toLocaleDateString()
    const [saving, setSaving] = useState(false)
    const [newNote, setNewNote] = useState("")
    const [addingNote, setAddingNote] = useState(false)
    const topRef = useRef(null)

    const initialValues = useMemo(
        () => {
            const safeNotes = Array.isArray(formData.notes) ? formData.notes : []
            return {
                notes: [],
                complete: false,
                ...formData,
                notes: safeNotes,
                complete: Boolean(formData.complete),
            }
        },
        [formData]
    )

    const persistFormData = typeof setFormData === "function" ? setFormData : null

    const handleSubmitForm = async (values) => {
        setSaving(true)
        await sleep(800)
        setSaving(false)
        onSubmit(values)
    }

    const handleAddNote = (form, notes = []) => {
        if (!newNote.trim()) return
        const note = { id: Date.now(), text: newNote.trim(), date: new Date().toLocaleString() }
        form.change("notes", [note, ...notes])
        setNewNote("")
        setAddingNote(false)
    }

    const handleCancel = (form) => {
        form.restart({})
        if (persistFormData) {
            persistFormData({})
        }
        setAddingNote(false)
        setNewNote("")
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
                                    marginBottom: "12px",
                                    fontSize: "1.6rem",
                                    fontWeight: "600",
                                }}
                            >
                                {school?.name || "Metema"} – School Inspection Form
                            </h2>
                            <p style={{ color: "#555", marginBottom: "28px", fontSize: "0.95rem" }}>
                                Inspection date: {today}
                            </p>

                            <Divider margin="8px 0" />

                            <div style={sectionStyle}>
                                <h4 style={{ marginTop: 0 }}>Basic Information</h4>
                                <Field name="reportDate">
                                    {({ input, meta }) => {
                                        const showError = shouldShowError(meta)
                                        return (
                                            <InputField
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

                            <div style={sectionStyle}>
                                <Divider margin="10px 0" />
                                <h4 style={{ marginTop: 0 }}>Learning Environment</h4>
                                {learningFields.map((field) => (
                                    <Field key={field.name} name={field.name}>
                                        {({ input, meta }) => {
                                            const showError = shouldShowError(meta)
                                            return (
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
                                            )
                                        }}
                                    </Field>
                                ))}
                            </div>

                            <div style={sectionStyle}>
                                <Divider margin="10px 0" />
                                <h4 style={{ marginTop: 0 }}>Infrastructure and Facilities</h4>

                                <Field name="computerLab">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Help>Does the school have a computer lab available for learners?</Help>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    checked={input.value === "yes"}
                                                    onChange={() => {
                                                        input.onChange("yes")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    checked={input.value === "no"}
                                                    onChange={() => {
                                                        input.onChange("no")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.computerLab === "yes" && (
                                    <>
                                        <Help>The computer lab is in good condition.</Help>
                                        <RatingSelect name="computerLabCondition" label="Computer lab condition (1–5)" />
                                    </>
                                )}

                                <Divider margin="10px 0" />

                                <Field name="electricity">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Help>Does the school have a stable electricity supply?</Help>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    checked={input.value === "yes"}
                                                    onChange={() => {
                                                        input.onChange("yes")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    checked={input.value === "no"}
                                                    onChange={() => {
                                                        input.onChange("no")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.electricity === "yes" && (
                                    <>
                                        <Help>The electricity supply is in good condition. </Help>
                                        <RatingSelect name="electricityCondition" label="Electricity condition (1–5)" />
                                    </>
                                )}
                            </div>

                            <div style={sectionStyle}>
                                <Divider margin="10px 0" />
                                <h4 style={{ marginTop: 0 }}>Hygiene and Sanitation</h4>
                                {hygieneFields.map((field) => (
                                    <Field key={field.name} name={field.name}>
                                        {({ input, meta }) => {
                                            const showError = shouldShowError(meta)
                                            return (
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
                                            )
                                        }}
                                    </Field>
                                ))}

                                <Divider margin="5px 2" />

                                <Field name="handwash">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Help>Does the school have handwashing facilities?</Help>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    checked={input.value === "yes"}
                                                    onChange={() => {
                                                        input.onChange("yes")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    checked={input.value === "no"}
                                                    onChange={() => {
                                                        input.onChange("no")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.handwash === "yes" && (
                                    <>
                                        <Help>The handwashing facilities are in good condition. </Help>
                                        <RatingSelect
                                            name="handwashCondition"
                                            label="Handwashing facilities condition (1–5)"
                                        />
                                    </>
                                )}
                            </div>

                            <div style={sectionStyle}>
                                <Divider margin="10px 0" />
                                <h4 style={{ marginTop: 0 }}>Safety and Environment</h4>
                                <Field name="yard">
                                    {({ input, meta }) => (
                                        <div>
                                            <FieldGroup>
                                                <Help>Does the school have a yard or playground area?</Help>
                                                <Radio
                                                    label="Yes"
                                                    name={input.name}
                                                    checked={input.value === "yes"}
                                                    onChange={() => {
                                                        input.onChange("yes")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                                <Radio
                                                    label="No"
                                                    name={input.name}
                                                    checked={input.value === "no"}
                                                    onChange={() => {
                                                        input.onChange("no")
                                                        input.onBlur()
                                                    }}
                                                    onFocus={input.onFocus}
                                                />
                                            </FieldGroup>
                                            {renderFieldError(meta)}
                                        </div>
                                    )}
                                </Field>

                                {values?.yard === "yes" && (
                                    <>
                                        <Help>The yard/playground is kept clean, tidy and safe. </Help>
                                        <RatingSelect
                                            name="yardCondition"
                                            label="Yard/playground condition (1–5)"
                                        />
                                    </>
                                )}
                            </div>

                            <div style={sectionStyle}>
                                <Divider margin="20px 0" />
                                <h4 style={{ marginTop: 0 }}>Notes</h4>
                                {addingNote ? (
                                    <Box>
                                        <TextAreaField
                                            label="Write note"
                                            value={newNote}
                                            onChange={({ value }) => setNewNote(value)}
                                        />
                                        <Box marginTop="8px" display="flex" gap="8px">
                                            <Button
                                                small
                                                primary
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
                                        </Box>
                                    </Box>
                                ) : (
                                    <Button small secondary type="button" onClick={() => setAddingNote(true)}>
                                        Write note
                                    </Button>
                                )}
                                {notes.length === 0 ? (
                                    <p style={{ color: "#666" }}>No notes added yet.</p>
                                ) : (
                                    notes.map((n) => (
                                        <Box key={n.id} padding="8px 0" borderBottom="1px solid #eee">
                                            <p style={{ margin: "0 0 4px 0" }}>{n.text}</p>
                                            <Tag neutral>{n.date}</Tag>
                                        </Box>
                                    ))
                                )}
                            </div>
                                                            <Divider margin="10px 0" />

                            <div style={sectionStyle}>
                                <Box marginTop="16px" display="flex" justify="space-between">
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
                                </Box>
                            </div>
                        </form>
                    )
                }}
            </Form>
        </div>
    )
}
