use framework "Foundation"
use framework "AppKit"
use framework "WebKit"
use scripting additions
property NSString : a reference to current application's NSString
property NSData : a reference to current application's NSData
property win : missing value
property web : missing value
property partsFolder : missing value

-- autosave.json is the single board from before version 2. It is only read, never written.
on supportPath()
	return (current application's NSHomeDirectory() as text) & "/Library/Application Support/Music Board"
end supportPath

-- Each board and template is its own file in the boards folder.
on storePath(k)
	set f to my supportPath() & "/boards"
	current application's NSFileManager's defaultManager()'s createDirectoryAtPath:f withIntermediateDirectories:true attributes:(missing value) |error|:(missing value)
	return f & "/" & ((NSString's stringWithString:k)'s lastPathComponent() as text) & ".json"
end storePath

on run
	if win is not missing value then return
	set cfg to current application's WKWebViewConfiguration's alloc()'s init()
	cfg's setMediaTypesRequiringUserActionForPlayback:0
	-- Lets Tab reach every button, not only text boxes.
	cfg's |preferences|()'s setTabFocusesLinks:true
	set ucc to cfg's userContentController()
	ucc's addScriptMessageHandler:me |name|:"native"
	set saved to NSString's stringWithContentsOfFile:(my supportPath() & "/autosave.json") encoding:4 |error|:(missing value)
	if saved is not missing value then
		set js to (NSString's stringWithString:"window.NATIVE_STATE=")'s stringByAppendingString:saved
		ucc's addUserScript:(current application's WKUserScript's alloc()'s initWithSource:js injectionTime:0 forMainFrameOnly:true)
	end if
	--TEST--
	set r to current application's NSMakeRect(0, 0, 1360, 860)
	set win to current application's NSWindow's alloc()'s initWithContentRect:r styleMask:15 backing:2 defer:false
	win's setReleasedWhenClosed:false
	win's setTitle:"Music Board"
	win's setMinSize:(current application's NSMakeSize(1000, 640))
	win's setBackgroundColor:(current application's NSColor's colorWithSRGBRed:0.07 green:0.13 blue:0.12 alpha:1)
	win's setAppearance:(current application's NSAppearance's appearanceNamed:"NSAppearanceNameDarkAqua")
	win's setTitlebarAppearsTransparent:true
	set web to current application's WKWebView's alloc()'s initWithFrame:r configuration:cfg
	win's setContentView:web
	win's setDelegate:me
	win's |center|()
	win's setFrameAutosaveName:"MusicBoard"
	set res to current application's NSBundle's mainBundle()'s resourceURL()'s URLByAppendingPathComponent:"board"
	web's loadFileURL:(res's URLByAppendingPathComponent:"index.html") allowingReadAccessToURL:res
	win's makeKeyAndOrderFront:me
	win's makeFirstResponder:web
	current application's NSApp's activateIgnoringOtherApps:true
end run

on say_(t)
	web's evaluateJavaScript:("toast(" & (my quoteJS(t)) & ")") completionHandler:(missing value)
end say_

on quoteJS(t)
	set d to current application's NSJSONSerialization's dataWithJSONObject:{t} options:0 |error|:(missing value)
	set s to (NSString's alloc()'s initWithData:d encoding:4) as text
	return text 2 thru -2 of s
end quoteJS

on userContentController:c didReceiveScriptMessage:m
	set b to m's body()
	set k to (b's objectForKey:"type") as text
	if k is "store-put" then
		if not ((b's objectForKey:"text")'s writeToFile:(my storePath((b's objectForKey:"key") as text)) atomically:true encoding:4 |error|:(missing value)) as boolean then my say_("Could not save. Check that your disk has free space.")
	else if k is "store-get" then
		set t to NSString's stringWithContentsOfFile:(my storePath((b's objectForKey:"key") as text)) encoding:4 |error|:(missing value)
		if t is missing value then set t to NSString's stringWithString:"null"
		set js to NSString's stringWithString:("nativeGot(" & my quoteJS((b's objectForKey:"n") as text) & ",")
		set js to (js's stringByAppendingString:t)'s stringByAppendingString:")"
		web's evaluateJavaScript:js completionHandler:(missing value)
	else if k is "store-del" then
		set u to current application's NSURL's fileURLWithPath:(my storePath((b's objectForKey:"key") as text))
		current application's NSFileManager's defaultManager()'s trashItemAtURL:u resultingItemURL:(missing value) |error|:(missing value)
	else if k is "folder" then
		set p to current application's NSOpenPanel's openPanel()
		p's setCanChooseFiles:false
		p's setCanChooseDirectories:true
		p's setCanCreateDirectories:true
		p's setPrompt:"Save here"
		p's setMessage:"Choose where to put the folder of sounds"
		if (p's runModal()) as integer is 1 then
			my makeParts(p's |URL|(), (b's objectForKey:"name") as text)
			web's evaluateJavaScript:"nativeFolder(true)" completionHandler:(missing value)
		else
			web's evaluateJavaScript:"nativeFolder(false)" completionHandler:(missing value)
		end if
	else if k is "saveIn" then
		if partsFolder is not missing value then
			set d to NSData's alloc()'s initWithBase64EncodedString:(b's objectForKey:"data") options:0
			set n to (b's objectForKey:"name")'s lastPathComponent()
			if not (d's writeToURL:(partsFolder's URLByAppendingPathComponent:n) atomically:true) as boolean then my say_("Could not save " & (n as text))
		end if
	else if k is "save" then
		set p to current application's NSSavePanel's savePanel()
		p's setNameFieldStringValue:(b's objectForKey:"name")
		if (p's runModal()) as integer is 1 then my writeOut(b's objectForKey:"data", p's |URL|())
	else if k is "open" then
		set fileSort to (b's objectForKey:"kind") as text
		set p to current application's NSOpenPanel's openPanel()
		if fileSort is "sound" then
			p's setAllowedFileTypes:{"wav", "mp3", "m4a", "aac", "aif", "aiff", "flac"}
		else
			p's setAllowedFileTypes:{"json"}
		end if
		if (p's runModal()) as integer is 1 then my readIn(fileSort, p's |URL|())
	end if
end userContentController:didReceiveScriptMessage:

-- Makes a new folder, adding a number if the name is taken, so nothing is replaced.
on makeParts(u, n)
	set fm to current application's NSFileManager's defaultManager()
	set i to 1
	set f to u's URLByAppendingPathComponent:n
	repeat while (fm's fileExistsAtPath:(f's |path|())) as boolean
		set i to i + 1
		set f to u's URLByAppendingPathComponent:(n & " " & i)
	end repeat
	fm's createDirectoryAtURL:f withIntermediateDirectories:true attributes:(missing value) |error|:(missing value)
	set partsFolder to f
end makeParts

on writeOut(b64, u)
	set d to NSData's alloc()'s initWithBase64EncodedString:b64 options:0
	if (d's writeToURL:u atomically:true) as boolean then
		my say_("Saved " & (u's lastPathComponent() as text))
	else
		my say_("Could not save there. Try another folder.")
	end if
end writeOut

on readIn(fileSort, u)
	set d to NSData's dataWithContentsOfURL:u
	if d is missing value then
		my say_("Could not read that file")
		return
	end if
	set js to NSString's stringWithString:("nativeFile(" & my quoteJS(fileSort) & "," & my quoteJS(u's lastPathComponent() as text) & ",\"")
	set js to (js's stringByAppendingString:(d's base64EncodedStringWithOptions:0))'s stringByAppendingString:"\")"
	web's evaluateJavaScript:js completionHandler:(missing value)
end readIn

on windowWillClose:n
	tell me to quit
end windowWillClose:

on reopen
	if win is not missing value then win's makeKeyAndOrderFront:me
end reopen

on idle
	return 3600
end idle

on quit
	continue quit
end quit
