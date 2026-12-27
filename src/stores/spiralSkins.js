import { NaturalDate } from "natural-time-js";

// The tutorial is told on the present year, at noon. Its last rainbow day waits for a year that has two.
const DAY = 86400000;
const now = new NaturalDate(new Date().setUTCHours(12, 0, 0, 0), 0);
const noon = (day, year = now) => new Date(year.yearStart + (day - 0.5) * DAY); // of the nth day of the year
const at = (moon, day) => noon((moon - 1) * 28 + day);
let long = now;
while (long.yearDuration < 366) long = new NaturalDate(long.yearStart + (long.yearDuration + 10) * DAY, 0);

export const spiralSkins = {
  full: {
    default: {
      animationSpeed: 0.4,
      showDaysNumber: true,
      showDisplay: true,
      singleMoonView: false,
      showAnimation: true,
    },
    welcome: {
      context: {
        currentTime: new Date(1651758000000), // 010)05)22: days lived, days to come, and a moon in colours
        latitude: 42.42,
        longitude: 0,
      },
      animationSpeed: 0.4,
      descriptionTextKey: "tutorials.spiral.welcome.description",
      showDaysNumber: false,
      showDisplay: false,
      singleMoonView: false,
      showAnimation: false,
    },
    tutorial: [
      { // the whole year, before it is taken apart
        context: {
          currentTime: now.unixTime,
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.intro.title",
        descriptionTextKey: "tutorials.spiral.welcome.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
      },
      {
        context: {
          currentTime: at(1, 28),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step1.title",
        descriptionTextKey: "tutorials.spiral.step1.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
      },
      {
        context: {
          currentTime: at(2, 7),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step2.title",
        descriptionTextKey: "tutorials.spiral.step2.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
        singleMoonView: true,
      },
      {
        context: {
          currentTime: at(2, 8),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step3.title",
        descriptionTextKey: "tutorials.spiral.step3.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
        singleMoonView: true,
      },
      {
        context: {
          currentTime: at(2, 14),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step4.title",
        descriptionTextKey: "tutorials.spiral.step4.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
        singleMoonView: true,
      },
      {
        context: {
          currentTime: at(2, 14),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step5.title",
        descriptionTextKey: "tutorials.spiral.step5.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true,
      },
      {
        context: {
          currentTime: at(5, 5),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step6.title",
        descriptionTextKey: "tutorials.spiral.step6.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: at(11, 11),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step7.title",
        descriptionTextKey: "tutorials.spiral.step7.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: at(13, 28),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step8.title",
        descriptionTextKey: "tutorials.spiral.step8.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: noon(365),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step9.title",
        descriptionTextKey: "tutorials.spiral.step9.description",
        animationSpeed: 0.4,
        showAnimation: true,
        showDaysNumber: false,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: noon(366, long),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step10.title",
        descriptionTextKey: "tutorials.spiral.step10.description",
        animationSpeed: 0.4,
        showAnimation: true,
        showDaysNumber: false,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: new Date().setUTCHours(12,0,0,0),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step11.title",
        descriptionTextKey: "tutorials.spiral.step11.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: new Date(Date.UTC(2012, 11, 22, 12)),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step12.title",
        descriptionTextKey: "tutorials.spiral.step12.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
      {
        context: {
          currentTime: at(1, 28),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.step13.title",
        descriptionTextKey: "tutorials.spiral.step13.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        singleMoonView: true,
        showDisplay: true, // Keep it
      },
      /////END OF TUTORIAL/////
      {
        context: {
          currentTime: new Date().setUTCHours(12,0,0,0),
          latitude: 42.42,
          longitude: 0,
        },
        titleTextKey: "tutorials.spiral.end.title",
        descriptionTextKey: "tutorials.spiral.end.description",
        animationSpeed: 0.4,
        showDaysNumber: true,
        showDisplay: true, // Keep it
      },
    ]
  }
}