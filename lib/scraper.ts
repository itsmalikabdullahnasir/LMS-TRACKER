import type { Browser, Page } from "puppeteer"

export interface ScrapedAssignment {
  courseId: string
  courseName: string
  assignmentNo: number
  title: string
  status: string
  marks: number | null
  totalMarks: number | null
  deadline: Date
  description?: string
}

export interface ScrapeResult {
  success: boolean
  assignments: ScrapedAssignment[]
  error?: string
  captchaRequired?: boolean
  sessionTimeout?: boolean
}

export class BahriaLMSScraper {
  private browser: Browser | null = null
  private page: Page | null = null

  async initialize() {
    // Dynamic import to avoid build issues
    const puppeteer = await import("puppeteer")

    this.browser = await puppeteer.default.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-accelerated-2d-canvas",
        "--no-first-run",
        "--no-zygote",
        "--disable-gpu",
        "--disable-web-security",
        "--disable-features=VizDisplayCompositor",
      ],
    })

    this.page = await this.browser.newPage()

    // Set realistic viewport and user agent
    await this.page.setViewport({ width: 1366, height: 768 })
    await this.page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    )

    // Set extra headers
    await this.page.setExtraHTTPHeaders({
      "Accept-Language": "en-US,en;q=0.9",
      "Accept-Encoding": "gzip, deflate, br",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    })

    // Add stealth-like behavior manually
    await this.page.evaluateOnNewDocument(() => {
      // Remove webdriver property
      Object.defineProperty(navigator, "webdriver", {
        get: () => undefined,
      })

      // Mock plugins
      Object.defineProperty(navigator, "plugins", {
        get: () => [1, 2, 3, 4, 5],
      })

      // Mock languages
      Object.defineProperty(navigator, "languages", {
        get: () => ["en-US", "en"],
      })

      // Override permissions
      const originalQuery = window.navigator.permissions.query
      window.navigator.permissions.query = (parameters) =>
        parameters.name === "notifications"
          ? Promise.resolve({ state: Notification.permission })
          : originalQuery(parameters)
    })
  }

  // Helper function to wait for a specified time
  private async wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  async scrapeAssignments(
    enrollmentId: string,
    password: string,
    instituteId: string,
    selectedSemester?: string,
  ): Promise<ScrapeResult> {
    try {
      if (!this.page) await this.initialize()

      console.log(
        "Starting scrape for:",
        enrollmentId,
        "at institute:",
        instituteId,
        "semester:",
        selectedSemester || "current",
      )

      // Step 1: Navigate to CMS login page
      console.log("Navigating to CMS login...")
      await this.page!.goto("https://cms.bahria.edu.pk/Logins/Student/Login.aspx", {
        waitUntil: "networkidle2",
        timeout: 30000,
      })

      // Check for captcha
      const hasCaptcha = await this.page!.$('#captchaImage, .captcha, [src*="captcha"]')
      if (hasCaptcha) {
        console.log("Captcha detected")
        return {
          success: false,
          assignments: [],
          captchaRequired: true,
          error: "Captcha verification required. Please try again later.",
        }
      }

      // Step 2: Select Institute first
      console.log("Selecting institute...")
      await this.page!.waitForSelector("#BodyPH_ddlInstituteID", { timeout: 10000 })
      await this.page!.select("#BodyPH_ddlInstituteID", instituteId)
      await this.wait(2000) // Wait for any dynamic loading

      // Step 3: Fill login form with correct selectors
      console.log("Filling login form...")

      // Use the correct field IDs from the debug output
      const enrollmentSelectors = [
        "#BodyPH_tbEnrollment",
        "input[name='ctl00$BodyPH$tbEnrollment']",
        "#txtRollNo",
        "#BodyPH_txtRollNo",
        "input[name*='txtRollNo']",
        "input[placeholder*='Roll']",
        "input[placeholder*='Enrollment']",
      ]
      let enrollmentField = null

      for (const selector of enrollmentSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 3000 })
          enrollmentField = selector
          console.log("Found enrollment field:", selector)
          break
        } catch (e) {
          console.log("Selector not found:", selector)
        }
      }

      if (!enrollmentField) {
        return {
          success: false,
          assignments: [],
          error: "Could not find enrollment ID field on login page",
        }
      }

      // Fill enrollment ID
      await this.page!.click(enrollmentField, { clickCount: 3 })
      await this.page!.type(enrollmentField, enrollmentId, { delay: 100 })

      // Wait for password field with correct selectors
      const passwordSelectors = [
        "#BodyPH_tbPassword",
        "input[name='ctl00$BodyPH$tbPassword']",
        "#txtPassword",
        "#BodyPH_txtPassword",
        "input[name*='txtPassword']",
        "input[type='password']",
        "input[placeholder*='Password']",
      ]
      let passwordField = null

      for (const selector of passwordSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 3000 })
          passwordField = selector
          console.log("Found password field:", selector)
          break
        } catch (e) {
          console.log("Password selector not found:", selector)
        }
      }

      if (!passwordField) {
        return {
          success: false,
          assignments: [],
          error: "Could not find password field on login page",
        }
      }

      // Fill password
      await this.page!.click(passwordField, { clickCount: 3 })
      await this.page!.type(passwordField, password, { delay: 100 })

      // Step 4: Click login button with correct selector
      console.log("Clicking login button...")

      const loginSelectors = ["#BodyPH_btnLogin", "#btnLogin", "a[onclick*='ButtonClick']", ".btn-primary"]
      let loginButton = null

      for (const selector of loginSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 3000 })
          loginButton = selector
          console.log("Found login button:", selector)
          break
        } catch (e) {
          console.log("Login button selector not found:", selector)
        }
      }

      if (!loginButton) {
        return {
          success: false,
          assignments: [],
          error: "Could not find login button",
        }
      }

      // Click login and wait for navigation
      try {
        await Promise.all([
          this.page!.waitForNavigation({ waitUntil: "networkidle2", timeout: 15000 }),
          this.page!.click(loginButton),
        ])
      } catch (navError) {
        console.log("Navigation after login failed, checking current page...")
        await this.wait(3000)
      }

      // Check if login was successful
      const currentUrl = this.page!.url()
      console.log("Current URL after login:", currentUrl)

      if (currentUrl.includes("Login.aspx")) {
        // Check for error messages
        const errorElement = await this.page!.$(".alert-danger, .error, #lblMessage, .text-danger")
        let errorMessage = "Invalid credentials or institute selection"

        if (errorElement) {
          errorMessage = await this.page!.evaluate((el) => el.textContent?.trim() || "Login failed", errorElement)
        }

        console.log("Login failed:", errorMessage)
        return {
          success: false,
          assignments: [],
          error: errorMessage,
        }
      }

      // Step 5: Look for "Go To LMS" link
      console.log("Looking for Go To LMS link...")

      const lmsSelectors = [
        'a[href*="GoToLMS.aspx"]',
        'a[href*="GoToLMS"]',
        'a:contains("Go To LMS")',
        '.list-group-item[href*="GoToLMS"]',
      ]

      let lmsUrl = null

      for (const selector of lmsSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 5000 })
          lmsUrl = await this.page!.$eval(selector, (el) => el.href)
          console.log("Found LMS link:", selector, "URL:", lmsUrl)
          break
        } catch (e) {
          console.log("LMS selector not found:", selector)
        }
      }

      // If we can't find the link, try to construct the URL manually
      if (!lmsUrl) {
        console.log("Could not find LMS link, trying manual URL...")
        lmsUrl = "https://cms.bahria.edu.pk/Sys/Common/GoToLMS.aspx"
      }

      // Step 6: Navigate to LMS
      console.log("Navigating to LMS:", lmsUrl)
      await this.page!.goto(lmsUrl, { waitUntil: "networkidle2", timeout: 30000 })

      // Wait for redirect to LMS dashboard
      await this.wait(3000)
      console.log("Current URL after LMS redirect:", this.page!.url())

      // Step 7: Navigate to assignments page
      console.log("Navigating to assignments page...")
      const baseUrl = this.page!.url().split("/").slice(0, 3).join("/")
      await this.page!.goto(`${baseUrl}/Student/Assignments.php`, { waitUntil: "networkidle2", timeout: 30000 })

      console.log("Now on assignments page:", this.page!.url())

      // Step 8: Handle Semester Selection FIRST (with page reload handling)
      console.log("Looking for semester dropdown...")
      const semesterSelectors = ["#semesterId", "select[name='semesterName']"]
      let semesterDropdown = null

      for (const selector of semesterSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 15000 })
          semesterDropdown = selector
          console.log("Found semester dropdown:", selector)
          break
        } catch (e) {
          console.log("Semester dropdown selector not found:", selector)
        }
      }

      if (semesterDropdown) {
        // Get all semester options
        const semesters = await this.page!.$$eval(`${semesterDropdown} option`, (options) =>
          options
            .map((option) => ({
              value: option.value,
              text: option.textContent?.trim() || "",
              selected: option.selected,
            }))
            .filter((semester) => semester.value && semester.value !== ""),
        )

        console.log(
          `Found ${semesters.length} semesters:`,
          semesters.map((s) => s.text),
        )

        // Determine which semester to select
        let targetSemester = null

        if (selectedSemester) {
          // Use the semester specified by user
          targetSemester = semesters.find((s) => s.value === selectedSemester || s.text.includes(selectedSemester))
        }

        if (!targetSemester) {
          // Fall back to current semester or first selected
          targetSemester =
            semesters.find((s) => s.selected) || semesters.find((s) => s.text.includes("Summer-2025")) || semesters[0]
        }

        const currentlySelected = semesters.find((s) => s.selected)

        // Only change semester if it's not already the desired one
        if (targetSemester && (!currentlySelected || currentlySelected.value !== targetSemester.value)) {
          console.log(`Changing semester to: ${targetSemester.text} (${targetSemester.value})`)

          // Handle the page reload that happens when semester changes
          try {
            await Promise.all([
              // Wait for navigation/reload after semester selection
              this.page!.waitForNavigation({ waitUntil: "networkidle2", timeout: 25000 }),
              // Select the semester (this triggers SelectSemester() and page reload)
              this.page!.select(semesterDropdown, targetSemester.value),
            ])
            console.log("✅ Semester selection completed with page reload")
          } catch (navError) {
            console.log("⚠️ Navigation timeout after semester selection, checking if page loaded...")
            await this.wait(8000) // Longer wait for slow connections

            // Check if we're still on the assignments page
            if (!this.page!.url().includes("Assignments.php")) {
              console.log("❌ Page navigation failed, trying to reload assignments page...")
              await this.page!.goto(`${baseUrl}/Student/Assignments.php`, {
                waitUntil: "networkidle2",
                timeout: 30000,
              })
            }
          }

          // Wait additional time for the page to fully load after semester change
          await this.wait(5000)
          console.log("Current URL after semester selection:", this.page!.url())
        } else {
          console.log(`✅ Already on correct semester: ${currentlySelected?.text || "default"}`)
        }
      } else {
        console.log("No semester dropdown found, proceeding with default semester")
      }

      // Step 9: Get all courses and scrape assignments (after semester selection)
      const assignments: ScrapedAssignment[] = []

      // Wait for course dropdown with correct selector (re-find after potential page reload)
      console.log("Looking for course dropdown after semester selection...")
      const courseSelectors = ["#courseId", "select[name='courseName']"]
      let courseDropdown = null

      for (const selector of courseSelectors) {
        try {
          await this.page!.waitForSelector(selector, { timeout: 20000 })
          courseDropdown = selector
          console.log("Found course dropdown:", selector)
          break
        } catch (e) {
          console.log("Course dropdown selector not found:", selector)
        }
      }

      if (!courseDropdown) {
        return {
          success: false,
          assignments: [],
          error: "Could not find course dropdown on assignments page after semester selection",
        }
      }

      // Wait longer for courses to load after semester selection
      console.log("Waiting for courses to load...")
      await this.wait(8000) // Extended wait for courses to populate

      // Get all course options with retry logic
      let courses = []
      let retryCount = 0
      const maxRetries = 3

      while (courses.length === 0 && retryCount < maxRetries) {
        courses = await this.page!.$$eval(`${courseDropdown} option`, (options) =>
          options
            .map((option) => ({
              value: option.value,
              text: option.textContent?.trim() || "",
            }))
            .filter((course) => course.value && course.value !== ""),
        )

        if (courses.length === 0) {
          console.log(`No courses found, retry ${retryCount + 1}/${maxRetries}...`)
          await this.wait(5000)
          retryCount++
        }
      }

      console.log(
        `Found ${courses.length} courses for selected semester:`,
        courses.map((c) => c.text),
      )

      if (courses.length === 0) {
        return {
          success: true,
          assignments: [],
          error:
            "No courses found for the selected semester. This might be normal if you haven't enrolled in any courses for this semester.",
        }
      }

      // Loop through each course
      for (const course of courses) {
        try {
          console.log(`Scraping assignments for: ${course.text} (${course.value})`)

          // Select the course
          await this.page!.select(courseDropdown, course.value)
          await this.wait(6000) // Wait longer for assignments to load after GetCourses() call

          // Check if the specific assignment table structure exists
          const assignmentTable = await this.page!.$(".box-body.table-responsive .table.table-hover")

          if (assignmentTable) {
            console.log(`Found assignment table for ${course.text}`)

            // Scrape assignment data using the exact HTML structure you provided
            const courseAssignments = await this.page!.evaluate((courseInfo) => {
              const assignments: any[] = []

              // Look for the specific table structure: .box-body.table-responsive .table.table-hover tbody tr
              const rows = document.querySelectorAll(".box-body.table-responsive .table.table-hover tbody tr")

              // Skip the header row (first tr contains th elements)
              const dataRows = Array.from(rows).filter((row) => row.querySelector("td"))

              console.log(`Found ${dataRows.length} assignment rows for ${courseInfo.text}`)

              dataRows.forEach((row, index) => {
                const cells = row.querySelectorAll("td")

                if (cells.length >= 8) {
                  // Based on your HTML structure:
                  // 0: Assign. No.
                  // 1: Title
                  // 2: Assignment (Solution File) Remarks
                  // 3: Added Submission
                  // 4: Marks Obtained
                  // 5: Returned Submission (Comments)
                  // 6: Action
                  // 7: Deadline

                  const assignmentNo = cells[0]?.textContent?.trim() || (index + 1).toString()
                  const title = cells[1]?.textContent?.trim() || "Untitled Assignment"

                  // Parse marks from column 4
                  const marksText = cells[4]?.textContent?.trim() || ""
                  let marks = null
                  let totalMarks = null

                  if (marksText && !marksText.includes("Not marked yet") && marksText !== "---") {
                    const markMatch = marksText.match(/(\d+)(?:\s*[/]\s*(\d+))?/)
                    if (markMatch) {
                      marks = Number.parseInt(markMatch[1])
                      totalMarks = markMatch[2] ? Number.parseInt(markMatch[2]) : null
                    }
                  }

                  // Parse status from column 6 (Action)
                  let status = "Pending"
                  const actionCell = cells[6]
                  if (actionCell) {
                    const actionText = actionCell.textContent?.trim() || ""
                    const actionHTML = actionCell.innerHTML || ""

                    if (actionHTML.includes("Deadline Exceeded") || actionText.includes("Deadline Exceeded")) {
                      status = "Overdue"
                    } else if (actionText.includes("Submitted") || actionHTML.includes("Submitted")) {
                      status = "Submitted"
                    } else if (marksText && !marksText.includes("Not marked yet")) {
                      status = "Submitted"
                    }
                  }

                  // Parse deadline from column 7
                  let deadline = new Date()
                  deadline.setDate(deadline.getDate() + 7) // Default to 1 week from now

                  const deadlineCell = cells[7]
                  if (deadlineCell) {
                    const deadlineText = deadlineCell.textContent?.trim() || ""

                    // Parse date format like "18 February 2025-11:55 pm"
                    const dateMatch = deadlineText.match(/(\d{1,2})\s+(\w+)\s+(\d{4})-(\d{1,2}):(\d{2})\s*(am|pm)/i)
                    if (dateMatch) {
                      const day = Number.parseInt(dateMatch[1])
                      const monthName = dateMatch[2]
                      const year = Number.parseInt(dateMatch[3])
                      let hour = Number.parseInt(dateMatch[4])
                      const minute = Number.parseInt(dateMatch[5])
                      const ampm = dateMatch[6].toLowerCase()

                      // Convert month name to number
                      const months = [
                        "january",
                        "february",
                        "march",
                        "april",
                        "may",
                        "june",
                        "july",
                        "august",
                        "september",
                        "october",
                        "november",
                        "december",
                      ]
                      const month = months.findIndex((m) => m.startsWith(monthName.toLowerCase()))

                      // Convert 12-hour to 24-hour format
                      if (ampm === "pm" && hour !== 12) hour += 12
                      if (ampm === "am" && hour === 12) hour = 0

                      if (month !== -1) {
                        deadline = new Date(year, month, day, hour, minute)
                      }
                    }
                  }

                  // Only add if we have meaningful data
                  if (title && title !== "Untitled Assignment" && title.length > 0) {
                    assignments.push({
                      courseId: courseInfo.value,
                      courseName: courseInfo.text,
                      assignmentNo: Number.parseInt(assignmentNo) || index + 1,
                      title,
                      status,
                      marks,
                      totalMarks,
                      deadline: deadline.toISOString(),
                      description: title,
                    })
                  }
                }
              })

              return assignments
            }, course)

            if (courseAssignments.length > 0) {
              assignments.push(
                ...courseAssignments.map((a) => ({
                  ...a,
                  deadline: new Date(a.deadline),
                })),
              )
              console.log(`✅ Found ${courseAssignments.length} assignments for ${course.text}`)
            } else {
              console.log(`📝 No assignments found in table for ${course.text}`)
            }
          } else {
            console.log(`📋 No assignment table found for ${course.text} - likely no assignments uploaded`)
          }

          // Small delay between courses to avoid overwhelming the server
          await this.wait(2000)
        } catch (courseError) {
          console.error(`❌ Error scraping course ${course.text}:`, courseError)
          // Continue with next course even if one fails
          continue
        }
      }

      console.log(`🎯 Total assignments scraped: ${assignments.length}`)

      // If no assignments found at all, return appropriate message
      if (assignments.length === 0) {
        return {
          success: true,
          assignments: [],
          error: "No assignments uploaded for any of your courses in the selected semester yet.",
        }
      }

      return {
        success: true,
        assignments,
      }
    } catch (error) {
      console.error("Scraping error:", error)

      // Check for session timeout
      if (this.page && this.page.url().includes("Login.aspx")) {
        return {
          success: false,
          assignments: [],
          sessionTimeout: true,
          error: "Session timeout. Please try logging in again.",
        }
      }

      return {
        success: false,
        assignments: [],
        error: error instanceof Error ? error.message : "Unknown scraping error",
      }
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
      this.page = null
    }
  }
}
