/* Diary Demonstration */

// Execute in strict mode to prevent some common mistakes
"use strict";

/**
 * Make diary data item
 * @param type Type of item to create, either "text" or "image"
 * @param data Item data, either text or data URL
 * @returns JSON string to store in local storage
 */
function makeDiaryItem(type, data) {
    var itemObject = { type: type, data: data };
    return JSON.stringify(itemObject);
}


/**
 * Add a section to the page containing the given element
 * @param itemKey Key of item in local storage
 * @param childElement HTML element to place inside the section
 */
function addSection(itemKey, childElement) {
    // Create a section element to contain the new entry
    var sectionElement = document.createElement("section");

    // Give the section a class to allow styling
    sectionElement.classList.add("entry");

    // Add the element to the section
    sectionElement.appendChild(childElement);

    // Create a button to delete the entry
    var deleteButton = document.createElement("button");
    deleteButton.innerHTML = "&times;";
    deleteButton.setAttribute("aria-label", "Delete entry");

    // Create an event listener to delete the entry
    function deleteEntry() {
        // A new version of this function is created every time addSection is called,
        // so it can access all the variables available in this call to addSection

        // Ask before deleting, unless it's an empty text entry (nothing to lose)
        var isEmptyText = childElement.tagName == "TEXTAREA" && childElement.value == "";
        var what = childElement.tagName == "IMG" ? "photo" : "entry";
        if (!isEmptyText && !confirm("Delete this " + what + "? This can't be undone.")) {
            return;
        }

        // Remove the section from the page
        sectionElement.parentNode.removeChild(sectionElement);

        
        // Remove the item from local storage by key
        localStorage.removeItem(itemKey);
    }

    // Connect the event listener to the button 'click' event
    deleteButton.addEventListener("click", deleteEntry);

    // Add the delete button to the section
    sectionElement.appendChild(deleteButton);

    // Get a reference to the element containing the diary entries
    var diaryElement = document.querySelector("main");

    // Get a reference to the first button section (Add entry/photo) in the diary element
    var buttonElement = diaryElement.querySelector("section.button");

    // Add the section to the page after existing entries,
    // but before the buttons
    diaryElement.insertBefore(sectionElement, buttonElement);
}

/**
 * Add a text entry to the page
 * @param itemKey Key of item in local storage
 * @param initialText Initial text of diary entry
 * @param isNewEntry true if this is a new entry to start typing into
 */
function addTextEntry(itemKey, initialText, isNewEntry) {
    // Create a textarea element to edit the entry
    var textElement = document.createElement("textarea");
    textElement.rows = 5;
    textElement.placeholder = "(new entry)";
    // Give screen readers a name for the text box
    textElement.setAttribute("aria-label", "Diary entry");

    // Set the textarea's value to the given text 
    textElement.value = initialText;

    // Add a section to the page containing the textarea
    addSection(itemKey, textElement);

    // If this is a new entry (added by the user clicking a button)
    // move the focus to the textarea to encourage typing
    if (isNewEntry) {
        textElement.focus();
    }

    // Create an event listener to save the entry when it changes
    // (i.e. when the user types into the textarea)
    // Warn only once per failure, not on every keystroke
    var hasWarned = false;

    function saveEntry() {
        try {
            if (textElement.value == "") {
                // Don't keep blank entries: an emptied entry is removed from
                // storage, so it won't come back as a blank note after reloading
                localStorage.removeItem(itemKey);
            } else {
                localStorage.setItem(itemKey, makeDiaryItem("text", textElement.value));
            }
            hasWarned = false;
        } catch (error) {
            // Most likely storage is full (e.g. too many photos)
            console.error("Could not save entry:", error);
            if (!hasWarned) {
                hasWarned = true;
                alert("Sorry, this entry couldn't be saved because storage is full. " +
                    "Delete some photos or entries to make room.");
            }
        }
    }

    
    // Connect the saveEntry event listener to the textarea element 'change' event
    
    textElement.addEventListener("input", saveEntry);  
}

/**
 * Add an image entry to the page
 * @param itemKey Key of item in local storage
 * @param dataUrl Data URL of image data
 */
function addImageEntry(itemKey, dataUrl) {
    // Create a image element
    var imgElement = new Image();
    imgElement.alt = "Photo entry";

    // Load the image
    imgElement.src = dataUrl;

    // Add a section to the page containing the image
    addSection(itemKey, imgElement);
}

/**
 * Function to handle Add text button 'click' event
 */
function addEntryClick() {
    // Add an empty text entry, using the current timestamp to make a key
    var itemKey = "diary" + Date.now();
    var initialText = "";
    var isNewEntry = true;
    addTextEntry(itemKey, initialText, isNewEntry);
}

/**
 * Function to handle Add photo button 'click' event
 */
function addPhotoClick() {
    // Trigger the 'click' event of the hidden file input element
    // (as demonstrated in Block 3 Part 4)
    var inputElement = document.querySelector("#image input");
    inputElement.click();
}

/**
 * Shrink an image so its longest side is at most maxSize pixels
 * @param dataUrl Data URL of the original image
 * @param maxSize Maximum width or height in pixels
 * @param callback Function to call with the resized data URL
 */
function resizeImage(dataUrl, maxSize, callback) {
    var img = new Image();

    img.onload = function () {
        // Work out the scale (never enlarge small images)
        var scale = Math.min(1, maxSize / Math.max(img.width, img.height));

        // Make a canvas of the new size
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        // White background, so transparent PNGs don't turn black as JPEGs
        var context = canvas.getContext("2d");
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        // Draw the image scaled down, then export as JPEG at 80% quality
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL("image/jpeg", 0.8));
    };

    img.onerror = function () {
        alert("Sorry, that file couldn't be read as an image.");
    };

    img.src = dataUrl;
}

/**
 * Function to handle file input 'change' event
 * @param changeEvent file input 'change' event data
 */
function processFile(changeEvent) {
    let file = changeEvent.target.files[0];

    if (!file) return;

    // Create a function to add an image entry using a data URL
    function addImage(dataUrl) {
        // Add a new image entry, using the current timestamp to make a key
        var itemKey = "diary" + Date.now();
        try {
            localStorage.setItem(itemKey, makeDiaryItem("image", dataUrl));
            addImageEntry(itemKey, dataUrl);
        } catch (error) {
            alert("Sorry, that photo is too large to save.");
        }
    }
    // read a file when it is selected:
    var reader = new FileReader();
    reader.onload = function (event) {
        // Shrink the photo before saving it
        resizeImage(event.target.result, 1000, addImage);
    };
    reader.readAsDataURL(file);
    // Clear the file selection (allows selecting the same file again)
    changeEvent.target.value = "";
}

/**
 * Show the diary items in local storage as diary entries on the page
 */
function showEntries() {
    console.log("Adding items from local storage to the page");

    // Build a sorted list of keys for diary items
    var diaryKeys = [];

    // Loop through each key in storage by index
    for (var index = 0; index < localStorage.length; index++) {
        var key = localStorage.key(index);

        // If the key begins with "diary", assume it is for a diary entry
        // There may be other data in local storage, so we will ignore that
        if (key.slice(0, 5) == "diary") {
            // Append this key to the list of known diary keys
            diaryKeys.push(key);
        }
    }

    // Although browser developer tools show items in key order,
    // their actual order is browser-dependent, so sort the keys,
    // so that our diary entries are shown in the right order!
    diaryKeys.sort();

    // Loop through each diary item in storage by key
    for (var index = 0; index < diaryKeys.length; index++) {
        var key = diaryKeys[index];

        // Decode the item; skip anything that isn't valid diary JSON
        // (e.g. other data on the same origin whose key starts with "diary")
        var item;
        try {
            item = JSON.parse(localStorage.getItem(key));
        } catch (error) {
            console.error("Skipping unreadable item " + key + ":", error);
            continue;
        }

        if (!item || typeof item !== "object") {
            console.error("Skipping unexpected item " + key + ":", item);
        } else if (item.type == "text") {
            // Assume the data attribute is text
            addTextEntry(key, item.data, false);
        } else if (item.type == "image") {
            // Assume the data attribute is an image URL
            addImageEntry(key, item.data);
        } else {
            // Unknown type - show an error and skip it
            console.error("Unexpected item " + key + ":", item);
        }
    }
}

/**
 * Check whether local storage can be used
 * @returns true if local storage is available
 */
function storageAvailable() {
    try {
        // When storage is blocked (e.g. cookies disabled), just reading
        // window.localStorage throws an error instead of returning nothing
        return !!window.localStorage && localStorage.length >= 0;
    } catch (error) {
        return false;
    }
}

/**
 * Function to connect event listeners and start the application
 */
function initialize() {
    // Check for local storage support
    if (!storageAvailable()) {
        // This could be more elegant, but is sufficient for our demo
        document.querySelector("main").outerHTML =
            "<h1>Error: localStorage not supported!</h1>";

        // Stop the demo
        return;
    }

    // Connect the Add entry and Add photo button 'click' events
    var addEntryButton = document.querySelector("#text button");
    var addPhotoButton = document.querySelector("#image button");
    addEntryButton.addEventListener("click", addEntryClick);
    addPhotoButton.addEventListener("click", addPhotoClick);

    // Connect the input file 'change' event listener
    // (note this may not trigger if you repeatedly select the same file)
    var inputElement = document.querySelector("#image input");
    inputElement.addEventListener("change", processFile);


    // Update the page to reflect stored items
    showEntries();
}

// Connect event listeners and start the application when the page loads
window.addEventListener("DOMContentLoaded", initialize);
