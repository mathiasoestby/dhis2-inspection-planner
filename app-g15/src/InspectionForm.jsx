import React from 'react'
import { Box, InputField, Button, NoticeBox } from '@dhis2/ui'

export default function InspectionForm({
    school,
    onSubmit,
    formData = {},
    setFormData = () => {},
}) {
    const handleChange = (field, value) => {
        setFormData({ ...formData, [field]: value })
    }

    const handleSubmit = () => {
        if (!formData.learners || !formData.teachers) {
            alert('Please fill in all required fields before submitting.')
            return
        }
        onSubmit(formData)
    }

    return (
        <Box
            padding="32px"
            marginLeft="48px"
            maxWidth="600px"
            background="var(--colors-grey050)"
            borderRadius="8px"
            elevation="medium"
        >
            <h2 style={{ marginBottom: '1rem', color: 'var(--colors-grey900)' }}>
                School Inspection Form
            </h2>

            <NoticeBox title="Inspecting" info>
                School: <strong>{school?.name}</strong>
            </NoticeBox>

            <Box marginTop="16px">
                <InputField
                    label="Number of learners"
                    type="number"
                    value={formData.learners || ''}
                    onChange={({ value }) => handleChange('learners', value)}
                    dense
                />

                <InputField
                    label="Number of teachers"
                    type="number"
                    value={formData.teachers || ''}
                    onChange={({ value }) => handleChange('teachers', value)}
                    dense
                />

                <InputField
                    label="Number of classrooms"
                    type="number"
                    value={formData.classrooms || ''}
                    onChange={({ value }) => handleChange('classrooms', value)}
                    dense
                />

                <InputField
                    label="Number of toilets"
                    type="number"
                    value={formData.toilets || ''}
                    onChange={({ value }) => handleChange('toilets', value)}
                    dense
                />

                <InputField
                    label="Number of textbooks"
                    type="number"
                    value={formData.textbooks || ''}
                    onChange={({ value }) => handleChange('textbooks', value)}
                    dense
                />

                <InputField
                    label="Number of seats/desks"
                    type="number"
                    value={formData.seats || ''}
                    onChange={({ value }) => handleChange('seats', value)}
                    dense
                />

                <InputField
                    label="Female learners"
                    type="number"
                    value={formData.femaleLearners || ''}
                    onChange={({ value }) => handleChange('femaleLearners', value)}
                    dense
                />

                <InputField
                    label="Male learners"
                    type="number"
                    value={formData.maleLearners || ''}
                    onChange={({ value }) => handleChange('maleLearners', value)}
                    dense
                />

                <InputField
                    label="Female teachers"
                    type="number"
                    value={formData.femaleTeachers || ''}
                    onChange={({ value }) => handleChange('femaleTeachers', value)}
                    dense
                />

                <InputField
                    label="Male teachers"
                    type="number"
                    value={formData.maleTeachers || ''}
                    onChange={({ value }) => handleChange('maleTeachers', value)}
                    dense
                />

                <Box marginTop="24px">
                    <Button primary onClick={handleSubmit}>
                        Submit inspection
                    </Button>
                </Box>
            </Box>
        </Box>
    )
}
