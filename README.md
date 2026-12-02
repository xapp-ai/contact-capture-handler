## Contact Capture Handler

A custom handler for capturing contact information.

### What is 📣 stentor?

An Apache 2.0 licensed open source framework for building conversational applications. It supports a variety of channels, NLU, and is extensible by creating custom handlers.

### Configuration

#### Handler Data

`captureLead` - Defaults to false, turns on or off the ability to capture lead data.

#### The default form

When the handler builds its own form (no custom form on the handler data) it sends:

- `progress: "steps"`, so a channel shows "Step 1 of 3" and a progress bar instead of the header's
  default labels. Setting `headerOverrides` switches this to `progress: "labels"` and the labels
  you wrote are shown.
- The message box with a `title`: "What's going on?" on the booking form, "How can we help?" on
  the contact-only form. Only the booking form's message box carries an example `placeholder`.
  `messageDescription` becomes the field's `description`; without one, the channel writes its own
  line on why the message matters.

`header`, `labelHeader` and the message `label` are still sent for channels that predate
`progress` and `description`.

#### Environment Variables


`PLACES_API_KEY` - A Google Places API Key

`DISABLE_DEFAULT_RESPONSES` - Disables default responses, will throw an error response if an unknown content key is requested.