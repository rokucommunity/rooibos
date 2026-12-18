' Runs on its own thread so it keeps counting while the main or render thread is stuck.
' Test groups set `activity` when a test (or setup/tearDown) begins and ends. If one
' activity runs longer than `timeout` ms, the whole run is failed: the result and
' shutdown lines the CLI waits for are printed, then the app is sent Home - or, where the
' device refuses that, halted in the debugger.
function init()
    m.top.functionName = "rooibosWatchdog_run"
end function

function rooibosWatchdog_run() as void
    timeout = m.top.timeout
    ' an integer field reads back as roInt
    if GetInterface(timeout, "ifInt") = invalid or timeout <= 0 then
        ' rooibos only starts the watchdog with a positive timeout, so this is a rooibos bug
        print "[Rooibos Error]: the testTimeout watchdog did not start - timeout is " + type(timeout) + " " + formatJson(timeout)
        return
    end if

    port = createObject("roMessagePort")
    m.top.observeField("activity", port)

    timer = createObject("roTimespan")
    current = invalid
    ' a test may have begun before the observer was in place
    current = rooibosWatchdog_applyActivity(m.top.activity, current, timer)

    pollInterval = 500
    if timeout < pollInterval then
        pollInterval = timeout
    end if

    while true
        msg = wait(pollInterval, port)
        if type(msg) = "roSGNodeEvent" then
            current = rooibosWatchdog_applyActivity(msg.getData(), current, timer)
        end if

        ' never touch m.top below: a field read waits on the render thread, which may be the one that is stuck
        if current <> invalid and timer.totalMilliseconds() > timeout then
            rooibosWatchdog_abort(current, timeout, timer.totalMilliseconds())
            return
        end if
    end while
end function

function rooibosWatchdog_applyActivity(activity as dynamic, current as dynamic, timer as object) as dynamic
    if type(activity) <> "roAssociativeArray" then
        return current
    end if
    if activity.state = "begin" then
        timer.mark()
        name = activity.name
        if GetInterface(name, "ifString") = invalid then
            name = "unknown test"
        end if
        return name
    else if activity.state = "end" then
        return invalid
    end if
    return current
end function

function rooibosWatchdog_abort(name as string, timeout as integer, elapsed as integer) as void
    print ""
    print "[Rooibos Timeout]: '" + name + "' was still running after " + elapsed.toStr() + "ms (testTimeout is " + timeout.toStr() + "ms). Failing the whole run."
    print "[Rooibos Result]: FAIL"
    print "[Rooibos Shutdown]"

    ' the stuck thread can't exit the app itself, so go Home from here
    ut = createObject("roUrlTransfer")
    ut.SetUrl("http://localhost:8060/keypress/Home")
    code = ut.PostFromString("")
    if code = 200 then
        return
    end if

    ' Many devices refuse ECP calls from apps (403). Rooibos only runs as a dev channel,
    ' where STOP suspends every thread - so the stuck test stops running, and the debugger's
    ' thread list shows exactly where it was stuck. An external Home (the CLI sends one)
    ' still closes the app.
    print "[Rooibos Timeout]: the device refused the Home keypress (HTTP " + code.toStr() + "), so stopping every thread instead. The 'Threads:' list below shows where the test was stuck."
    stop
end function
