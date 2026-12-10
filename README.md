# Avatar volunteers

A student prototype from the Taejae University civic course with Shenzhen University (December 2026). Volunteers at home take over Shenzhen's public robots when they get stuck. Each take-over is labelled, so the robot learns the public place it couldn't handle.

Sister service: [Hire-a-Robot](https://da-dawit.github.io/hire-a-robot/).

- `index.html`: start page for volunteers
- `robot.html`: what a visitor sees after scanning a robot's code, including "Ask for a person"
- `console.html`: the pilot console, a simulated shift: take over, help, hand back, label
- `handovers.html`: what robots learned this week (the hand-over log)
- `apply.html`: apply to volunteer, using the task-list pattern
- `venues.html` and `request.html`: for stations and venues
- `about.html`: the problem, what's real and what's an example, and the sources

Open a robot page and the pilot console in two windows: a request made on the robot appears in the console.

The quotes are real, translated into English, with usernames removed; each links to its original. The station, robots, volunteer, requests, log and dates are examples. Everything you enter stays in your browser (localStorage).

Built with [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) (MIT licence), following the structure of the Department for Education's open-source [Apply for teacher training](https://github.com/DFE-Digital/apply-for-teacher-training). No GOV.UK branding is used, and the typeface is Arial.

To rebuild the pages, run `python src/build.py [path/to/voices.js]`. It needs Jinja2.
