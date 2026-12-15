## Contributing

Fixes are welcome as pull requests. For a new feature, please raise an issue first so the idea can be agreed before you write it.

Xplore is a global ServiceNow application, so there is nothing to build or install on your own machine. To work on it:

1. Install the update set from `dist` on a personal developer instance. Xplore opens at `/snd_xplore.do`.
2. Make your change on that instance and test it there.
3. Copy the change into the matching file in `src` and open a pull request. Say what you changed and how you tested it.

`src` holds the application's scripts, style sheets and UI macros, one file per record, in the folder layout of the ServiceNow Extension for VS Code. A change to anything else on a record, such as a condition or a property's default, has no file there, so describe it in the pull request.

Leave `dist` out of your pull request. The release update set is published from the maintainer's instance.

When you write code:

* Match the style of the file you are changing, and give a new function a JSDoc comment.
* Don't load anything from a CDN. Since 5.02 every dependency is served from the instance.
* Test your change on your own instance before opening a pull request, and say what you checked.