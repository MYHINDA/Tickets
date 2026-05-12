<?php

namespace App\Http\Controllers\api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TicketResource;
use App\Models\Ticket;
use DB;
use Illuminate\Http\Request;

class TicketController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Ticket::query();

        // filters

        if ($request->has('status')) {
            $query->where('status', $request->input('status'));
        }

        if($request->has('priority')) {
            $query->where('priority', $request->input('priority'));
        }

        if ($request->has('assigned_user_id')) {
            $query->where('assigned_user_id', $request->input('assigned_user_id'));
        }

        // sorts — רק עמודות מורשות (מניעת הזרקה ל־orderBy)
        $allowedSort = ['id', 'title', 'status', 'priority', 'created_at', 'updated_at', 'assigned_user_id'];
        $column = $request->input('sort_by', 'created_at');
        if (! in_array($column, $allowedSort, true)) {
            $column = 'created_at';
        }
        $direction = strtolower((string) $request->input('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc';

        $perPage = (int) $request->input('per_page', 15);
        $perPage = max(1, min($perPage, 200));

        $results = $query->orderBy($column, $direction)->paginate($perPage);

        

        return TicketResource::collection($results);
    }



    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'status' => 'sometimes|in:open,in_progress,closed',
            'priority' => 'sometimes|in:low,medium,high',
            'assigned_user_id' => 'nullable|exists:users,id',
        ]);

        $validated['status'] = $validated['status'] ?? 'open';
        $validated['priority'] = $validated['priority'] ?? 'medium';

        if ($validated['status'] === 'closed' && empty($validated['assigned_user_id'])) {
            return response()->json([
                'message' => 'לא ניתן לסגור טיקט ללא משתמש משוייך. בחר משתמש או השאר את הסטטוס פתוח/בביצוע.',
            ], 422);
        }

        $item = Ticket::create($validated);

        return new TicketResource($item);
    }

    /**
     * Display the specified resource.
     */
    public function show(Ticket $ticket)
    {
        return new TicketResource($ticket);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Ticket $ticket)
    {
        $validated = $request->validate([
            'title' => 'sometimes|required|string|max:255',
            'status' => 'sometimes|in:open,in_progress,closed',
            'priority' => 'sometimes|in:low,medium,high',
            'assigned_user_id' => 'nullable|exists:users,id',
        ]);

        $newStatus = $validated['status'] ?? $ticket->status;
        $assignedAfterUpdate = array_key_exists('assigned_user_id', $validated)
            ? $validated['assigned_user_id']
            : $ticket->assigned_user_id;

        if ($newStatus === 'closed' && $assignedAfterUpdate === null) {
            return response()->json([
                'message' => 'לא ניתן לסגור טיקט ללא משתמש משוייך. בחר משתמש או השאר את הסטטוס פתוח/בביצוע.',
            ], 422);
        }

        $ticket->update($validated);

        return new TicketResource($ticket);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Ticket $ticket)
    {
        $ticket->delete();

        return response()->noContent();
    }

    public function getOpenTickets()
    {
        // given code
        // $tickets = DB::select("SELECT * FROM tickets WHERE status = 'open'");
        // return $tickets;
        
        // solution1
        // return TicketResource::collection(Ticket::where('status', 'open')->get());
        
        // solution2 
        return Ticket::where('status', 'open')->get();
    }
}
