import React, { useState } from "react"
import {
    Box,
    Button,
    InputField,
    Divider,
    SingleSelect,
    SingleSelectOption,
    FieldSet,
    FieldGroup,
    Radio,
    HelpText,
    Checkbox,
    TextAreaField,
    Tag,
} from "@dhis2/ui"

export default function InspectionForm({ school, onSubmit, formData = {}, setFormData = () => {} }) {
    const [saving, setSaving] = useState(false)
    const [notes, setNotes] = useState([])
    const [newNote, setNewNote] = useState("")
    const [addingNote, setAddingNote] = useState(false)

    const handleChange = (field, value) => setFormData({ ...formData, [field]: value })

    const handleSubmit = () => {
        if (!formData.reportDate) {
            alert("Please select a report date before submitting.")
            return
        }
        setSaving(true)
        setTimeout(() => {
            setSaving(false)
            onSubmit(formData)
        }, 800)
    }

    const handleAddNote = () => {
        if (!newNote.trim()) return
        const note = { id: Date.now(), text: newNote.trim(), date: new Date().toLocaleString() }
        setNotes([note, ...notes])
        setNewNote("")
        setAddingNote(false)
    }

    return (
        <Box
            maxWidth="900px"
            margin="auto"
            background="#fff"
            borderRadius="6px"
            padding="24px"
        >
            {/* --- HEADER --- */}
            <h2 style={{ marginBottom: "8px" }}>School inspection in Edutopia</h2>
            <Divider margin="1px 0" />

            {/* ---------- BASIC INFO ---------- */}
            <h4>Basic Information</h4>
            <InputField
                required
                label="Report date"
                type="date"
                value={formData.reportDate || ""}
                onChange={({ value }) => handleChange("reportDate", value)}
            />
            <InputField required label="Organisation unit" value={school?.parent || ""} disabled />

            {/* ---------- LEARNING ENVIRONMENT ---------- */}
            <Divider margin="1px 0" />
            <h4>Learning Environment</h4>
            <InputField
                label="Number of learners"
                type="number"
                value={formData.learners || ""}
                onChange={({ value }) => handleChange("learners", value)}
                dense
            />
            <InputField
                label="Number of teachers"
                type="number"
                value={formData.teachers || ""}
                onChange={({ value }) => handleChange("teachers", value)}
                dense
            />
            <InputField
                label="Number of textbooks"
                type="number"
                value={formData.textbooks || ""}
                onChange={({ value }) => handleChange("textbooks", value)}
                dense
            />
            <InputField
                label="Number of seats/desks"
                type="number"
                value={formData.seats || ""}
                onChange={({ value }) => handleChange("seats", value)}
                dense
            />
            <InputField
                label="Total number of classrooms"
                type="number"
                value={formData.classrooms || ""}
                onChange={({ value }) => handleChange("classrooms", value)}
            />

            {/* ---------- INFRASTRUCTURE ---------- */}
            <Divider margin="1px 0" />
            <h4>Infrastructure and Facilities</h4>

            <FieldSet legend="Does the school have a computer lab available for learners?">
                <FieldGroup>
                    <Radio
                        label="Yes"
                        name="computerLab"
                        value="yes"
                        checked={formData.computerLab === "yes"}
                        onChange={({ value }) => handleChange("computerLab", value)}
                    />
                    <Radio
                        label="No"
                        name="computerLab"
                        value="no"
                        checked={formData.computerLab === "no"}
                        onChange={({ value }) => handleChange("computerLab", value)}
                    />
                </FieldGroup>
                <HelpText>The lab should be accessible and functional for learners.</HelpText>
            </FieldSet>

            <SingleSelect
                label="The computer lab is in good condition"
                selected={formData.computerLabCondition || ""}
                onChange={({ selected }) => handleChange("computerLabCondition", selected)}
            >
                <SingleSelectOption label="Strongly disagree" value="1" />
                <SingleSelectOption label="Disagree" value="2" />
                <SingleSelectOption label="Undecided" value="3" />
                <SingleSelectOption label="Agree" value="4" />
                <SingleSelectOption label="Strongly agree" value="5" />
            </SingleSelect>

            <FieldSet legend="Does the school have a stable electricity supply?">
                <FieldGroup>
                    <Radio
                        label="Yes"
                        name="electricity"
                        value="yes"
                        checked={formData.electricity === "yes"}
                        onChange={({ value }) => handleChange("electricity", value)}
                    />
                    <Radio
                        label="No"
                        name="electricity"
                        value="no"
                        checked={formData.electricity === "no"}
                        onChange={({ value }) => handleChange("electricity", value)}
                    />
                </FieldGroup>
            </FieldSet>

            <SingleSelect
                label="The electricity supply is in good condition"
                selected={formData.electricityCondition || ""}
                onChange={({ selected }) => handleChange("electricityCondition", selected)}
            >
                <SingleSelectOption label="Strongly disagree" value="1" />
                <SingleSelectOption label="Disagree" value="2" />
                <SingleSelectOption label="Undecided" value="3" />
                <SingleSelectOption label="Agree" value="4" />
                <SingleSelectOption label="Strongly agree" value="5" />
            </SingleSelect>

            <FieldSet legend="Does the school have a library for learners?">
                <FieldGroup>
                    <Radio
                        label="Yes"
                        name="library"
                        value="yes"
                        checked={formData.library === "yes"}
                        onChange={({ value }) => handleChange("library", value)}
                    />
                    <Radio
                        label="No"
                        name="library"
                        value="no"
                        checked={formData.library === "no"}
                        onChange={({ value }) => handleChange("library", value)}
                    />
                </FieldGroup>
            </FieldSet>

            <SingleSelect
                label="The school library is in good condition"
                selected={formData.libraryCondition || ""}
                onChange={({ selected }) => handleChange("libraryCondition", selected)}
            >
                <SingleSelectOption label="Strongly disagree" value="1" />
                <SingleSelectOption label="Disagree" value="2" />
                <SingleSelectOption label="Undecided" value="3" />
                <SingleSelectOption label="Agree" value="4" />
                <SingleSelectOption label="Strongly agree" value="5" />
            </SingleSelect>

            {/* ---------- HYGIENE ---------- */}
            <Divider margin="1px 0" />
            <h4>Hygiene and Sanitation</h4>

            <InputField
                label="Total number of toilets"
                type="number"
                value={formData.toilets || ""}
                onChange={({ value }) => handleChange("toilets", value)}
                dense
            />
            <InputField
                label="Number of toilets that are clean and secure"
                type="number"
                value={formData.cleanToilets || ""}
                onChange={({ value }) => handleChange("cleanToilets", value)}
                dense
            />

            <FieldSet legend="Does the school have handwashing facilities?">
                <FieldGroup>
                    <Radio
                        label="Yes"
                        name="handwash"
                        value="yes"
                        checked={formData.handwash === "yes"}
                        onChange={({ value }) => handleChange("handwash", value)}
                    />
                    <Radio
                        label="No"
                        name="handwash"
                        value="no"
                        checked={formData.handwash === "no"}
                        onChange={({ value }) => handleChange("handwash", value)}
                    />
                </FieldGroup>
                <HelpText>These should be located near toilets or classrooms.</HelpText>
            </FieldSet>

            <SingleSelect
                label="The handwashing facilities are in good condition"
                selected={formData.handwashCondition || ""}
                onChange={({ selected }) => handleChange("handwashCondition", selected)}
            >
                <SingleSelectOption label="Strongly disagree" value="1" />
                <SingleSelectOption label="Disagree" value="2" />
                <SingleSelectOption label="Undecided" value="3" />
                <SingleSelectOption label="Agree" value="4" />
                <SingleSelectOption label="Strongly agree" value="5" />
            </SingleSelect>

            {/* ---------- SAFETY ---------- */}
            <Divider margin="1px 0" />
            <h4>Safety and Environment</h4>

            <FieldSet legend="Does the school have a yard or playground area?">
                <FieldGroup>
                    <Radio
                        label="Yes"
                        name="yard"
                        value="yes"
                        checked={formData.yard === "yes"}
                        onChange={({ value }) => handleChange("yard", value)}
                    />
                    <Radio
                        label="No"
                        name="yard"
                        value="no"
                        checked={formData.yard === "no"}
                        onChange={({ value }) => handleChange("yard", value)}
                    />
                </FieldGroup>
                <HelpText>The yard should provide safe space for learners.</HelpText>
            </FieldSet>

            <SingleSelect
                label="The yard/playground is kept clean, tidy and safe"
                selected={formData.yardCondition || ""}
                onChange={({ selected }) => handleChange("yardCondition", selected)}
            >
                <SingleSelectOption label="Strongly disagree" value="1" />
                <SingleSelectOption label="Disagree" value="2" />
                <SingleSelectOption label="Undecided" value="3" />
                <SingleSelectOption label="Agree" value="4" />
                <SingleSelectOption label="Strongly agree" value="5" />
            </SingleSelect>

            {/* ---------- NOTES ---------- */}
            <Divider margin="10px 0" />
            <h4>Notes</h4>

            {addingNote ? (
                <Box>
                    <TextAreaField
                        label="Write note"
                        value={newNote}
                        onChange={({ value }) => setNewNote(value)}
                    />
                    <Box marginTop="8px" display="flex" gap="8px">
                        <Button small primary onClick={handleAddNote}>
                            Add note
                        </Button>
                        <Button
                            small
                            secondary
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
                <Button small secondary onClick={() => setAddingNote(true)}>
                    Write note
                </Button>
            )}

            <Divider margin="10px 0" />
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

            {/* ---------- STATUS ---------- */}
            <Divider margin="10px 0" />
            <h4>Status</h4>
            <Checkbox
                label="Complete event"
                checked={formData.complete || false}
                onChange={({ checked }) => handleChange("complete", checked)}
            />

            {/* ---------- ACTIONS ---------- */}
            <Box marginTop="24px" display="flex" justify="space-between">
                <Button secondary onClick={() => setFormData({})}>
                    Cancel
                </Button>
                <Button primary disabled={saving} onClick={handleSubmit}>
                    {saving ? "Saving to School Inspection..." : "Save and exit"}
                </Button>
            </Box>
        </Box>
    )
}
