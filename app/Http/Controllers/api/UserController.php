<?php

namespace App\Http\Controllers\api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return User::all();
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
        ]);

        $user = User::create($validated);

        return response()->json($user, 201);

    }

    /**
     * Display the specified resource.
     */
    public function show(User $user)
    {
        return response()->json($user);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'string|max:255',
            'email' => 'string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'string|min:8|confirmed',
        ]);

        $user->update($validated);

        return response()->json($user);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        $user->delete();
        return response()->json(null, 204);
    }

    public function report()
    {
        // a report of the users with their tickets. how many they have and how many is completed.
        $report = User::withCount([
        'tickets as total_tickets',
        'tickets as in_progress_tickets' => function ($query) {
            $query->where('status', 'in_progress');
        },
        'tickets as closed_tickets' => function ($query) {
            $query->where('status', 'closed');
        },
        'tickets as high_priority_tickets' => function ($query) {
            $query->where('priority', 'high');
    }])
    ->get()
    // add statistics to each user
    ->map(function ($user){
        $user->completion_rate = $user->total_tickets > 0 ? round(($user->closed_tickets / $user->total_tickets) * 100, 2).'%' : '0%';    
        return $user;
    });

        return response()->json($report);
    }

}
