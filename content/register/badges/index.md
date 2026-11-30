+++
# Headless bundle that holds the registration form's badge data.
# It is never rendered or listed; the {{< register >}} shortcode on /register/ reads its files.
# See docs/registration.md.
title = 'Badge data for registration'
[build]
  render = 'never'
  list = 'never'
  publishResources = false
+++
