use framework "Foundation"
use framework "AppKit"
use framework "WebKit"
use scripting additions
property NSString : a reference to current application's NSString
property NSData : a reference to current application's NSData
property win : missing value
property web : missing value

on keepPath()
	set f to (current application's NSHomeDirectory() as text) & "/Library/Application Support/Music Board"
	current application's NSFileManager's defaultManager()'s createDirectoryAtPath:f withIntermediateDirectories:true attributes:(missing value) |error|:(missing value)
	return f & "/autosave.json"
end keepPath

on run
	if win is not missing value then return
	set cfg to current application's WKWebViewConfiguration's alloc()'s init()
	cfg's setMediaTypesRequiringUserActionForPlayback:0
	set ucc to cfg's userContentController()
	ucc's addScriptMessageHandler:me |name|:"native"
	set saved to NSString's stringWithContentsOfFile:(my keepPath()) encoding:4 |error|:(missing value)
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
	if k is "keep" then
		(b's objectForKey:"text")'s writeToFile:(my keepPath()) atomically:true encoding:4 |error|:(missing value)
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
