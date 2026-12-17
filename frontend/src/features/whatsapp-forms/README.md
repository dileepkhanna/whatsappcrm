# WhatsApp Forms Feature

## Quick Start

This feature is now accessible at `/user/whatsapp-forms` in the application.

## Component Structure

```
WhatsAppForms (Main Container)
├── Header
│   ├── Icon + Title + Description
│   └── Actions (Sync from Meta, New Form)
├── Statistics Cards
│   ├── Total Forms
│   ├── Published Forms
│   └── Draft Forms
├── Tabs
│   ├── My Forms Tab
│   │   ├── Empty State (when no forms)
│   │   └── Form Cards Grid
│   │       └── Form Card
│   │           ├── Name + Description
│   │           ├── Status Chips
│   │           └── Actions (Send, Edit, Menu)
│   └── Submissions Tab
│       └── FormSubmissions Component
└── Dialogs
    ├── FormBuilder (Create/Edit)
    └── SendFormDialog (Single/Bulk Send)
```

## Usage Examples

### Access the Feature
Navigate to: **Dashboard → WhatsApp Forms** (in sidebar under "WHATSAPP FORMS" category)

### Create a New Form

1. Click **"New Form"** button
2. Fill in form details:
   - **Name**: "Contact Form"
   - **Description**: "Get in touch with us"
3. Add fields:
   - Click **"Add Field"**
   - Configure field name (snake_case): `full_name`
   - Set label: "Full Name"
   - Choose type: "Text Input"
   - Toggle "Required" if needed
4. Click **"Create Form"**

### Send a Form

1. Find your form in the list
2. Click **"Send"** button
3. Choose send mode:
   - **Single Send**: Enter phone number with country code
   - **Bulk Send**: Select phonebook or paste multiple numbers
4. Click **"Send Form"**

### View Submissions

1. Switch to **"Submissions"** tab
2. View all submissions in table format
3. Click eye icon to view details
4. Export to CSV using **"Export CSV"** button

## Field Types Supported

| Type | Description | Configuration |
|------|-------------|---------------|
| **TextInput** | Single-line text field | Input type: text, number, email, phone, password |
| **TextArea** | Multi-line text field | Placeholder optional |
| **Dropdown** | Single selection dropdown | Add multiple options |
| **RadioButtonsGroup** | Radio button selection | Add multiple options |
| **CheckboxGroup** | Multiple checkbox selection | Add multiple options |
| **DatePicker** | Date selection | No additional config needed |

## API Endpoints Used

```typescript
// Forms Management
GET    /api/waform/get-forms          // Get all forms
POST   /api/waform/create-form        // Create new form
POST   /api/waform/update-form        // Update form
POST   /api/waform/delete-form        // Delete form
GET    /api/waform/sync-forms         // Sync from Meta

// Sending Forms
POST   /api/waform/send-form          // Send to single contact
POST   /api/waform/send-form-auto     // Send with auto template handling
POST   /api/waform/send-form-bulk     // Send to multiple contacts

// Submissions
GET    /api/waform/submissions        // Get all submissions
POST   /api/waform/delete-submissions // Delete submissions
```

## Key Features

✅ **Visual Form Builder** - Drag-and-drop style interface for creating forms
✅ **Multiple Field Types** - Support for all WhatsApp Flow field types
✅ **Smart Sending** - Auto-detects conversation state and sends template if needed
✅ **Bulk Operations** - Send to multiple contacts at once
✅ **Submission Tracking** - View and manage all form submissions
✅ **CSV Export** - Export submissions for external processing
✅ **Meta Sync** - Import existing forms from Meta
✅ **Status Management** - Track published vs draft forms
✅ **Responsive Design** - Works on mobile, tablet, and desktop

## Form Validation Rules

- ✅ Form name is required
- ✅ At least one field required
- ✅ Field names must be in snake_case (e.g., `full_name`, `email_address`)
- ✅ Selection fields (Dropdown, Radio, Checkbox) must have at least one option
- ✅ Phone numbers must include country code (e.g., `+1234567890`)

## Troubleshooting

### Form not sending?
- Verify phone number includes country code
- Check Meta API credentials are configured
- Ensure form is published (not draft)

### Submissions not showing?
- Verify webhook is configured
- Check webhook points to `/api/waform/submit`
- Ensure form is published and flow_id is valid

### Sync not working?
- Check Meta API access token
- Verify WABA ID is correct
- Ensure you have forms created in Meta Business Manager

## Best Practices

1. **Field Naming**: Use descriptive snake_case names (e.g., `customer_phone`, `preferred_time`)
2. **Required Fields**: Mark essential fields as required to ensure data quality
3. **Field Order**: Put most important fields first
4. **Description**: Add clear descriptions to help users understand the form purpose
5. **Testing**: Always test send to yourself before sending to customers
6. **Phonebooks**: Create phonebooks for organized bulk sending

## Technical Details

### State Management
- Uses React hooks (`useState`, `useEffect`)
- Local component state for UI
- API calls for data persistence

### Styling
- Material-UI components
- Responsive grid layout
- Theme-aware design (supports dark mode)

### Type Safety
- Full TypeScript support
- Type definitions for all API calls
- Interface definitions for forms and submissions

### Error Handling
- Try-catch blocks for API calls
- User-friendly error messages
- Toast notifications for feedback

## Related Documentation

- **Main Feature Docs**: See `/WHATSAPP_FORMS_FEATURE.md` in project root
- **Backend API**: See `/routes/waform.js`
- **Database Schema**: See `/whatscrm_schema.sql`

---

**Need Help?**
Check the troubleshooting section or review the complete feature documentation in `WHATSAPP_FORMS_FEATURE.md`
