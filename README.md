## Contact Capture Handler

A custom handler for capturing contact information.

### What is 📣 stentor?

An Apache 2.0 licensed open source framework for building conversational applications. It supports a variety of channels, NLU, and is extensible by creating custom handlers.

### Configuration

#### Handler Data

`captureLead` - Defaults to false, turns on or off the ability to capture lead data.

#### Field wording

Each field in `capture.data` can carry the business's own words:

- `title` - what the form calls the field. Without one, the standard label (`DEFAULT_FIELD_LABELS`).
- `question` - what the chat asks. Without one, the handler's response tagged `questionContentKey`,
  then a selection's `title`, then the standard question for the tag.
- `enums` - a selection's choices. In chat they go out as a `CHOICES` display for the chat widget to
  draw; a typed answer is matched to them.
- `radio` - `true` when a visitor picks one choice. Otherwise they can pick several, on the form and in
  chat. Several are kept as one text value ("A and B"; "A, B, and C"), so a lead's `SELECTION` field is
  always a string.
- `enumReplies` - what the chat says after a choice is picked, before its next question.

#### The default form

When the handler builds its own form (no custom form on the handler data) it sends:

- On the booking form, `progress: "labels"`: each step's header label is its heading, drawn
  beside "Step 1 of 3" (the service question, "Contact information", "Preferred date", "Review"),
  and the steps carry no title of their own. The date step's button reads "Review request", and
  the Review is set out on the left (`align: "left"` on its cards).
- On the contact-only form, `progress: "steps"`: the count and bar alone. Setting
  `headerOverrides` on either form sends `progress: "labels"` with the labels you wrote.
- The message box with a `title`: "What's going on?" on the booking form, "How can we help?" on
  the contact-only form. Only the booking form's message box carries an example `placeholder`.
  `messageDescription` becomes the field's `description`; without one, the channel writes its own
  line on why the message matters.

`header`, `labelHeader` and the message `label` are still sent for channels that predate
`progress` and `description`.

#### Environment Variables


`PLACES_API_KEY` - A Google Places API Key

`DISABLE_DEFAULT_RESPONSES` - Disables default responses, will throw an error response if an unknown content key is requested.